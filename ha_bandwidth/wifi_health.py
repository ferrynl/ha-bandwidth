"""Classify OpenWrt station events and summarize observed Wi-Fi interruptions."""
import calendar
from health_codec import decode
import re
import time
from bisect import bisect_left, bisect_right
from datetime import datetime

HOUR = 3600
GROUP_SECONDS = 30
MAX_SAMPLE_GAP = 150
BANDS = ("2g", "5g", "6g", "unknown")
METRICS = ("cpu_pct", "memory_pct", "jitter_ms", "loss_pct")
MAC = re.compile(r"\b(?:[0-9a-f]{2}:){5}[0-9a-f]{2}\b", re.I)
LOG_DATE = re.compile(r"^\w{3}\s+(\w{3})\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})\s+(\d{4})\s")
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
STATION = re.compile(r"\bhostapd(?:\[\d+\])?:\s+([\w.-]+):\s+(.*)", re.I)
INACTIVE = re.compile(r"\binactiv(?:ity|e)\b|\breason(?:\s+code)?[= :]+4\b", re.I)
FAILURE = re.compile(r"\b(?:failed|failure|timeout|timed out|low ack)\b|\breason(?:\s+code)?[= :]+(?:15|16|23|34)\b", re.I)
DISCONNECT = re.compile(r"\b(?:disconnected|disassociated|deauthenticated|deauthenticating|disassociating)\b", re.I)
CONNECT = re.compile(r"\b(?:AP-STA-CONNECTED|associated|reassociated)\b", re.I)


def router_clock(info, observed, timezone):
    local = info.get("localtime")
    if type(local) is not int or local <= 0:
        return None, 0, None
    utc = info.get("unixtime")
    # Older procd exposes only its wall clock encoded as epoch seconds.
    exact = type(utc) is int and utc > 0
    difference = local - (utc if exact else observed)
    offset = difference if exact else round(difference / 900) * 900
    if abs(offset) > 14 * HOUR:
        return None, 0, None
    skew = utc - observed if exact else difference - offset
    view = datetime.fromtimestamp(observed, timezone).utcoffset()
    return offset, skew, {"offset_minutes": offset // 60,
                          "zone_differs": offset != view.total_seconds(),
                          "skew_seconds": skew, "estimated": not exact}


def station_event(line, observed, offset, skew, names, bands):
    match = STATION.search(line)
    if not match:
        return None
    interface, message = match.groups()
    mac_match = MAC.search(message)
    if not mac_match:
        return None
    if INACTIVE.search(message):
        kind = "inactive"
    elif FAILURE.search(message):
        kind = "problem"
    elif DISCONNECT.search(message):
        kind = "unknown"
    elif CONNECT.search(message):
        kind = "connect"
    else:
        return None
    mac = mac_match[0].lower()
    timestamp = None
    date = LOG_DATE.match(line)
    if date and offset is not None:
        month, day, hour, minute, second, year = date.groups()
        try:
            wall = datetime(int(year), MONTHS.index(month) + 1, int(day), int(hour), int(minute), int(second))
            timestamp = calendar.timegm(wall.timetuple()) - offset
            if abs(skew) > 60:
                timestamp -= skew
        except ValueError:
            pass
    if timestamp is not None and timestamp > observed + 5:
        timestamp = None
    return {"mac": mac, "name": names.get(mac), "interface": interface,
            "band": bands.get(interface), "kind": kind, "timestamp": timestamp}


def record_logs(lines, wifi, hosts, info, clock_observed, log_observed, timezone):
    devices = wifi.get("devices", [])
    offset, skew, clock = router_clock(info, clock_observed, timezone)
    names = {row["mac"].lower(): row["name"] for row in hosts.values() if row.get("mac") and row.get("name")}
    names.update({row["mac"].lower(): row["name"] for row in devices
                  if row.get("mac") and row.get("name") and row["name"] != row["mac"]})
    candidates = {}
    for row in devices:
        if row.get("band") in BANDS and row.get("port"):
            candidates.setdefault(row["port"], set()).add(row["band"])
    bands = {interface: next(iter(values)) for interface, values in candidates.items() if len(values) == 1}
    bands.update(wifi.get("bands", {}))
    records = [station_event(line, log_observed, offset, skew, names, bands) for line in lines]
    return clock, records


def interruptions(events):
    result, active = [], {}
    for event in sorted(events, key=lambda row: row["timestamp"]):
        key = event["mac"], event["interface"]
        last = active.get(key)
        if event["kind"] == "connect":
            active.pop(key, None)
        elif last and event["timestamp"] - last["timestamp"] <= GROUP_SECONDS:
            last["messages"] += 1
            if event["kind"] == "problem" or last["kind"] == "unknown":
                last["kind"] = event["kind"]
            last["band"] = last["band"] or event["band"]
        else:
            active[key] = {**event, "messages": 1}
            result.append(active[key])
    return result


def average(values):
    values = [value for value in values if value is not None]
    return round(sum(values) / len(values), 2) if values else None


def report(samples, start, end):
    devices, events, probes = {}, [], {}
    hours = {ts: dict.fromkeys(BANDS, 0) for ts in range(start // HOUR * HOUR, end // HOUR * HOUR + 1, HOUR)}
    unavailable, clock_warnings, undated = 0, 0, 0
    incomplete, observed_hours, untimed_hours = set(), set(), set()
    latest_log_error = None
    successful_reads = 0
    latest_clock = None
    previous = start

    def mark_gap(begin, finish):
        incomplete.update(range(max(start, begin) // HOUR * HOUR, finish // HOUR * HOUR + 1, HOUR))

    for row in samples:
        observed = row["timestamp"]
        if observed >= start:
            if observed - previous > MAX_SAMPLE_GAP:
                mark_gap(previous, observed)
            previous = observed
            connectivity = row.get("connectivity", {})
            probes[observed] = [row.get("cpu_pct"), row.get("memory_pct"),
                                connectivity.get("router_jitter_ms"), connectivity.get("router_loss_pct")]
            for mac, name in row.get("wifi_seen", {}).items():
                devices.setdefault(mac, {})["name"] = name or devices.get(mac, {}).get("name")
        log = row.get("wifi_log")
        if log is None:
            if observed >= start:
                unavailable += 1
                errors = row.get("errors", {})
                latest_log_error = errors.get("log") or errors.get("connection")
                mark_gap(observed, observed)
            continue
        if observed >= start:
            latest_log_error = None
            successful_reads += 1
            observed_hours.add(observed // HOUR * HOUR)
            clock = log["clock"]
            latest_clock = clock
            if clock is None or clock["zone_differs"] or abs(clock["skew_seconds"]) > 60:
                clock_warnings += 1
            if log.get("gap", row.get("log_gap")):
                mark_gap(observed - MAX_SAMPLE_GAP, observed)
        for event in log["events"]:
            when = event["timestamp"]
            if when is None:
                if observed >= start:
                    undated += 1
                    untimed_hours.add(observed // HOUR * HOUR)
                    mark_gap(observed, observed)
                # Retain detection and names, but never bin an unknown timestamp.
                when = observed
            if start - GROUP_SECONDS <= when <= end:
                events.append({**event, "timestamp": when, "undated": event["timestamp"] is None})
                if when >= start:
                    device = devices.setdefault(event["mac"], {})
                    device["name"] = event["name"] or device.get("name")
    if end - previous > MAX_SAMPLE_GAP or not successful_reads:
        mark_gap(previous, end)

    probe_times = sorted(probes)
    matched = set()
    incidents = []
    for event in interruptions(events):
        when = event["timestamp"]
        if when < start:
            continue
        device = devices[event["mac"]]
        key = event["kind"]
        device[key] = device.get(key, 0) + 1
        event["name"] = device.get("name") or event["mac"]
        if not event["undated"] and key != "inactive":
            hours[when // HOUR * HOUR][event["band"] or "unknown"] += 1
            nearby = probe_times[bisect_left(probe_times, when - 120):bisect_right(probe_times, when + 120)]
            if nearby:
                matched.update(nearby)
                nearest = min(nearby, key=lambda ts: abs(ts - when))
                event["metrics"] = dict(zip(METRICS, probes[nearest]))
        incidents.append(event)

    ranked = sorted(({"mac": mac, "name": device.get("name") or mac, **{
        key: device.get(key, 0) for key in ("problem", "unknown", "inactive")}}
        for mac, device in devices.items()), key=lambda row: (-row["problem"], -row["unknown"], row["name"].casefold(), row["mac"]))
    comparisons = {}
    for i, key in enumerate(METRICS):
        with_event = [values[i] for ts, values in probes.items() if ts in matched and values[i] is not None]
        other = [values[i] for ts, values in probes.items() if ts not in matched and values[i] is not None]
        comparisons[key] = {"during": average(with_event), "other": average(other),
                            "during_count": len(with_event), "other_count": len(other)}
    timed_hours = observed_hours - untimed_hours
    return {"devices": ranked, "top": [row for row in ranked if row["problem"] or row["unknown"]][:10],
            "hours": [{"timestamp": ts, "complete": ts not in incomplete,
                       **{band: value if value or ts in timed_hours else None for band, value in counts.items()}}
                      for ts, counts in hours.items()],
            "events": incidents[-100:][::-1], "metrics": comparisons, "timezone": latest_clock,
            "log_error": latest_log_error, "successful_reads": successful_reads,
            "coverage": {"incomplete_hours": len(incomplete), "unavailable_samples": unavailable,
                         "clock_warnings": clock_warnings, "undated_messages": undated}}


def history(db, hours):
    end = int(time.time())
    start = end - hours * HOUR
    rows = db.execute("SELECT payload FROM router_health WHERE timestamp BETWEEN ? AND ? ORDER BY timestamp",
                      (start - MAX_SAMPLE_GAP, end))
    return report((decode(row[0]) for row in rows), start, end)
