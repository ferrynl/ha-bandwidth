"""Read-only OpenWrt diagnostics and bounded history."""
import hashlib
import json
import logging
import sqlite3
import time
from contextlib import closing
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from http.client import HTTPException
from zoneinfo import ZoneInfo

import wifi_health
from health_codec import decode, encode

from network_stability import health_connectivity
from openwrt import AccessDenied, OpenWrt, ubus_url

PROBE_ERRORS = (OSError, ValueError, HTTPException)
RETENTION = 90 * 86400
INTERVAL = 60


def percentage(value, total):
    if type(value) is int and type(total) is int and 0 <= value <= total and total:
        return round(value * 100 / total, 1)
    return None


def number(value):
    value = str(value).strip()
    return int(value) if value.isascii() and value.isdecimal() and len(value) <= 16 else None


def cpu_ticks(data):
    fields = data.splitlines()[0].split() if data else []
    values = [number(field) for field in fields[1:9]]
    if fields[:1] == ["cpu"] and len(values) >= 5 and None not in values:
        return [sum(values), values[3] + values[4]]
    return None


def cpu_usage(current, previous):
    if not current.get("cpu_ticks") or not previous.get("cpu_ticks"):
        return None
    uptime, last_uptime = current.get("uptime"), previous.get("uptime")
    if type(uptime) is not int or type(last_uptime) is not int or uptime < last_uptime:
        return None
    total, idle = (new - old for new, old in zip(current["cpu_ticks"], previous["cpu_ticks"]))
    return percentage(total - idle, total)


def router_log_event(line):
    message = line.lower()
    if any(term in message for term in ("out of memory", "oom-kill", "oom_reaper", "invoked oom-killer")):
        return "memory"
    if "nlbwmon" in message and any(term in message for term in ("error", "failed", "buffer", "no space", "overrun")):
        return "nlbwmon"
    if "conntrack" in message and any(term in message for term in ("table full", "dropping", "failed")):
        return "conntrack"
    if "netlink" in message and any(term in message for term in ("enobufs", "no buffer space", "overrun")):
        return "netlink"
    if any(term in message for term in ("hostapd:", "wpa_supplicant:", "ieee80211", "mt76")):
        if any(term in message for term in ("mesh-peer-disconnected", "mesh peer disconnected")):
            return "mesh"
        if any(term in message for term in ("disconnected", "deauthenticated", "disassociated",
                                            "failed", "timed out", "firmware crash", "ap-disabled")):
            return "wifi"
    if any(term in message for term in ("netifd:", "pppd[")) and any(
            term in message for term in ("wan", "connection terminated", "link down")):
        if any(term in message for term in (" is down", "link down", "connection terminated", "failed", "lost")):
            return "wan"
    if any(term in message for term in ("kern.warn", "kern.err", "kern.crit", "kern.alert", "kern.emerg")):
        return "kernel"
    return None


def log_overlap(fingerprints, previous):
    return next((size for size in range(min(len(previous), len(fingerprints)), 0, -1)
                 if previous[-size:] == fingerprints[:size]), 0)


def log_window(lines, previous):
    fingerprints = [hashlib.sha256(line.encode()).hexdigest()[:24] for line in lines]
    overlap = log_overlap(fingerprints, previous)
    events = {}
    for line in lines[overlap:]:
        event = router_log_event(line)
        if event:
            events[event] = events.get(event, 0) + 1
    return fingerprints, events, bool(previous and not overlap and len(lines) == 50)


def wifi_groups(devices):
    groups = {}
    for device in devices:
        mesh = device.get("connection") == "Via mesh"
        name = (device.get("port") if mesh else device.get("radio_name") or device.get("port"))
        name = name[:64] if isinstance(name, str) else "onbekend"
        band = device.get("band")
        band = band if band in ("2g", "5g", "6g") else None
        row = groups.setdefault((mesh, name, band), {
            "mesh": mesh, "name": name, "band": band, "clients": 0, "signals": 0, "weak": 0,
            "tx_retries": None, "tx_failed": None, "moves": 0,
        })
        row["clients"] += 1
        signal = device.get("radio", {}).get("signal")
        if type(signal) is int:
            row["signals"] += 1
            row["weak"] += signal <= -75
        for key in ("tx_retries", "tx_failed"):
            delta = device.get(key)
            if type(delta) is int and delta >= 0:
                row[key] = (row[key] or 0) + delta
        row["moves"] += device.get("moved") is True
    return list(groups.values())[:32]


def conntrack_stats(data):
    rows = [line.split() for line in data.splitlines() if line.strip()]
    if len(rows) < 2:
        return {}
    result = {}
    for key in ("insert_failed", "drop", "early_drop"):
        if key not in rows[0]:
            continue
        index = rows[0].index(key)
        try:
            result[key] = sum(int(row[index], 16) for row in rows[1:])
        except (ValueError, IndexError):
            continue
    return result


def netfilter_socket_drops(data):
    rows = [line.split() for line in data.splitlines() if line.strip()]
    if not rows or not {"Eth", "Drops", "Inode"}.issubset(rows[0]):
        return {}
    protocol, drops, inode = (rows[0].index(key) for key in ("Eth", "Drops", "Inode"))
    return {row[inode]: int(row[drops]) for row in rows[1:65]
            if len(row) > max(protocol, drops, inode) and row[protocol] == "12"
            and number(row[drops]) is not None and number(row[inode]) not in (None, 0)}


def tcp_counters(data):
    lines = [line.split()[1:] for line in data.splitlines() if line.startswith("Tcp:")]
    if len(lines) != 2 or len(lines[0]) != len(lines[1]):
        return {}
    return {key: value for key, raw in zip(*lines)
            if key in ("RetransSegs", "OutSegs", "EstabResets", "AttemptFails", "OutRsts")
            and (value := number(raw)) is not None}


def sample(router, wifi=None, *, diagnostics=True, log_cursor=(), hosts=None, timezone=None):
    result = {"timestamp": int(time.time()), "reachable": None, "errors": {}}
    try:
        url = ubus_url(router.settings["openwrt_url"])
        if not router.session:
            router.login(url)
        try:
            info = router.call(url, router.session, "system", "info", {})
        except AccessDenied:
            router.login(url)
            info = router.call(url, router.session, "system", "info", {})
    except AccessDenied as exc:
        result["errors"]["connection"] = f"session.login / system.info: {exc}"
        router.session = ""
        return result
    except PROBE_ERRORS as exc:
        result["errors"]["connection"] = f"session.login / system.info: {exc}"
        result["reachable"] = False
        router.session = ""
        return result
    result["reachable"] = True
    clock_observed = int(time.time())

    def read(key, obj, method, params):
        try:
            return router.call(url, router.session, obj, method, params)
        except PROBE_ERRORS as exc:
            result["errors"][key] = f"{obj}.{method} ({key}): {exc}"
            return {}

    def file_data(key, path):
        data = read(key, "file", "read", {"path": path}).get("data")
        return data if isinstance(data, str) else ""

    result["uptime"] = info.get("uptime")
    load = info.get("load")
    result["load"] = [round(v / 65536, 2) for v in load[:3] if type(v) is int] if isinstance(load, list) else []
    memory = info.get("memory")
    if isinstance(memory, dict):
        total, available = memory.get("total"), memory.get("available")
        result["memory"] = {"total": total, "available": available}
        if type(total) is int and type(available) is int:
            result["memory_pct"] = percentage(total - available, total)
    root = info.get("root")
    if isinstance(root, dict):
        total, free = root.get("total"), root.get("free")
        if type(total) is int and type(free) is int:
            result["storage_pct"] = percentage(total - free, total)
            if result["storage_pct"] is not None:
                result["storage_total_bytes"] = total * 1024
                result["storage_used_bytes"] = (total - free) * 1024
                available = root.get("avail")
                if type(available) is int and 0 <= available <= free:
                    result["storage_available_bytes"] = available * 1024
    result["cpu_ticks"] = cpu_ticks(file_data("cpu", "/proc/stat"))
    prefix = "/proc/sys/net/netfilter/nf_conntrack_"
    count = number(file_data("conntrack_count", prefix + "count"))
    limit = number(file_data("conntrack_max", prefix + "max"))
    result.update(conntrack_count=count, conntrack_max=limit, conntrack_pct=percentage(count, limit))

    result["conntrack_stats"] = conntrack_stats(file_data("conntrack_stats", "/proc/net/stat/nf_conntrack"))
    result["netlink_sockets"] = netfilter_socket_drops(file_data("netlink_stats", "/proc/net/netlink"))
    result["router_tcp"] = tcp_counters(file_data("tcp_stats", "/proc/net/snmp"))
    if not result["router_tcp"] and "tcp_stats" not in result["errors"]:
        result["errors"]["tcp_stats"] = "OpenWrt levert geen TCP-tellers in /proc/net/snmp."
    wan = read("wan_status", "network.interface.wan", "status", {})
    if isinstance(wan.get("up"), bool):
        result["wan_up"] = wan["up"]
    device = wan.get("l3_device") or wan.get("device")
    if isinstance(device, str) and device:
        link = read("wan_device", "network.device", "status", {"name": device})
        stats = link.get("statistics")
        if isinstance(stats, dict):
            result["wan_counters"] = {key: stats[key] for key in
                                      ("rx_errors", "tx_errors", "rx_dropped", "tx_dropped")
                                      if type(stats.get(key)) is int}
            result["wan_device"] = device

    if wifi and wifi.get("updated") and wifi.get("devices") is not None:
        age = result["timestamp"] - datetime.fromisoformat(wifi["updated"]).timestamp()
        if -1 <= age < 120 and wifi["devices"]:
            devices = wifi["devices"]
            result["wifi_clients"] = len(devices)
            result["wifi_groups"] = wifi_groups(devices)
            signals = [row.get("radio", {}).get("signal") for row in devices]
            measured_signals = [signal for signal in signals if type(signal) is int]
            result["wifi_signal_count"] = len(measured_signals)
            if measured_signals:
                result["wifi_weak"] = sum(signal <= -75 for signal in measured_signals)

    service = read("nlbwmon", "service", "list", {"name": "nlbwmon"})
    service_info = service.get("nlbwmon") or {}
    instances = service_info.get("instances") or {}
    instances = [instance for instance in instances.values() if isinstance(instance, dict)]
    if "nlbwmon" not in result["errors"]:
        result["nlbwmon_running"] = any(instance.get("running") is True for instance in instances)
    logs = read("log", "file", "exec", {"command": "/sbin/logread", "params": ["-l", "50"]})
    if logs.get("code") == 0 and isinstance(logs.get("stdout"), str):
        lines = logs["stdout"].splitlines()[-50:]
        result["log_cursor"], result["log_events"], result["log_gap"] = log_window(lines, list(log_cursor))
        previous = list(log_cursor)
        fingerprints = result["log_cursor"]
        overlap = log_overlap(fingerprints, previous)
        fresh_lines = lines[overlap:]
        records = [None] * len(fresh_lines)
        if timezone is not None:
            clock, records = wifi_health.record_logs(fresh_lines, wifi or {}, hosts or {}, info,
                                                    clock_observed, int(time.time()), timezone)
            result["wifi_log"] = {"clock": clock, "events": [record for record in records if record],
                                  "gap": not overlap and (bool(previous) or len(lines) == 50)}
        result["log_details"] = []
        for line, record in zip(fresh_lines, records):
            category = router_log_event(line)
            if category:
                detail = {"category": category, "message": line[:512]}
                if record and record["name"]:
                    detail["device_name"] = record["name"]
                result["log_details"].append(detail)
        result["log_matches"] = sum(router_log_event(line) == "nlbwmon" for line in lines)
    elif "log" not in result["errors"]:
        result["errors"]["log"] = "OpenWrt kon het logboek niet uitlezen."
    if not diagnostics:
        return result

    board = read("board", "system", "board", {})
    release = board.get("release") or {}
    result["board"] = {"model": board.get("model"), "release": release.get("description"),
                       "version": release.get("version")}
    try:
        periods = router.nlbw_query("periods").get("periods")
        if not isinstance(periods, list):
            raise ValueError("nlbwmon gaf geen lijst met meetperiodes.")
        result["periods"] = [p for p in periods if isinstance(p, str)][:100]
    except PROBE_ERRORS as exc:
        result["errors"]["periods"] = f"nlbwmon periods: {exc}"

    command = next((instance.get("command") for instance in instances
                    if isinstance(instance.get("command"), list)), [])
    options = {flag: value for flag, value in zip(command, command[1:]) if flag in ("-o", "-b")}
    directory = options.get("-o")
    result["netlink_buffer"] = number(options.get("-b"))
    if isinstance(directory, str) and directory.startswith("/"):
        result["database_directory"] = directory
        result["storage_temporary"] = directory.startswith(("/var/", "/tmp/")) or directory in ("/var", "/tmp")
        mounts = file_data("mounts", "/proc/mounts")
        candidates = []
        for line in mounts.splitlines():
            parts = line.split()
            if len(parts) >= 3:
                mount = parts[1].rstrip("/") or "/"
                if mount == "/" or directory == mount or directory.startswith(mount + "/"):
                    candidates.append((len(mount), parts[2]))
        if candidates:
            filesystem = max(candidates)[1]
            result["database_filesystem"] = filesystem
            result["storage_temporary"] = filesystem in ("tmpfs", "ramfs")
        if directory in ("/etc/nlbwmon-data", "/var/lib/nlbwmon"):
            entries = read("database", "file", "list", {"path": directory}).get("entries")
            if isinstance(entries, list):
                files = [entry for entry in entries if entry.get("type") == "file"
                         and number(entry.get("size")) is not None and not entry.get("name", "").startswith(".")]
                result["database_bytes"] = sum(int(entry["size"]) for entry in files)

    return result


def initialize(db):
    db.execute("CREATE TABLE IF NOT EXISTS router_health (timestamp INTEGER PRIMARY KEY, payload TEXT NOT NULL)")
    db.commit()


def store(db, value):
    with db:
        db.execute("INSERT OR REPLACE INTO router_health VALUES (?, ?)", (value["timestamp"], encode(value)))
        db.execute("DELETE FROM router_health WHERE timestamp < ?", (value["timestamp"] - RETENTION,))


def history(db, hours=24):
    cutoff = int(time.time()) - hours * 3600
    rows = db.execute("SELECT payload FROM router_health WHERE timestamp BETWEEN ? AND ? ORDER BY timestamp",
                      (cutoff, int(time.time())))
    samples = [decode(row[0]) for row in rows]
    for sample in samples:
        sample.pop("log_cursor", None)
        sample.pop("wifi_log", None)
        sample.pop("wifi_seen", None)
    return samples


def monitor(database, settings, wifi_status, host_status):
    router = OpenWrt(settings)
    previous, details = {}, {}
    timezone = ZoneInfo(settings.get("timezone", "Europe/Amsterdam"))
    seen_hour = None
    known_devices = {}
    pool = ThreadPoolExecutor(max_workers=7)
    cursor = []
    with closing(database()) as db:
        row = db.execute("SELECT payload FROM router_health ORDER BY timestamp DESC LIMIT 1").fetchone()
        if row:
            saved = decode(row[0]).get("log_cursor")
            if isinstance(saved, list):
                cursor = saved[-50:]
    next_diagnostics = 0
    keys = ("board", "periods", "netlink_buffer", "database_directory", "storage_temporary",
            "database_bytes", "database_filesystem")
    while True:
        started = time.monotonic()
        try:
            diagnostics = started >= next_diagnostics
            probe = pool.submit(health_connectivity, settings["openwrt_url"], pool)
            wifi = wifi_status()
            value = sample(router, wifi, diagnostics=diagnostics, log_cursor=cursor,
                           hosts=host_status(), timezone=timezone)
            hour = value["timestamp"] // 3600
            if seen_hour != hour:
                known_devices.clear()
            updated = wifi.get("updated")
            if updated and abs(value["timestamp"] - datetime.fromisoformat(updated).timestamp()) < 120:
                current = {row["mac"]: row["name"] if row["name"] != row["mac"] else None
                           for row in wifi["devices"] if row.get("mac") and row["connection"].startswith("Wifi")}
                value["wifi_seen"] = {mac: name for mac, name in current.items()
                                      if mac not in known_devices or known_devices[mac] != name}
            value["connectivity"] = probe.result()
            next_cursor = value.setdefault("log_cursor", cursor)
            uptime, last_uptime = value.get("uptime"), previous.get("uptime")
            if type(uptime) is int and type(last_uptime) is int and uptime >= last_uptime:
                value["conntrack_changes"] = {
                    key: total - last for key, total in value.get("conntrack_stats", {}).items()
                    if (last := previous.get("conntrack_stats", {}).get(key)) is not None and total >= last
                }
                value["router_tcp_changes"] = {
                    key: total - last for key, total in value.get("router_tcp", {}).items()
                    if (last := previous.get("router_tcp", {}).get(key)) is not None and total >= last
                }
                if value.get("wan_device") == previous.get("wan_device"):
                    value["wan_changes"] = {
                        key: total - last for key, total in value.get("wan_counters", {}).items()
                        if (last := previous.get("wan_counters", {}).get(key)) is not None and total >= last
                    }
                previous_sockets = previous.get("netlink_sockets", {})
                drops = [total - previous_sockets[inode] for inode, total in value.get("netlink_sockets", {}).items()
                         if inode in previous_sockets and total >= previous_sockets[inode]]
                if drops:
                    value["netlink_drops"] = sum(drops)
            value["cpu_pct"] = cpu_usage(value, previous)
            previous = value.copy()
            if diagnostics and value["reachable"]:
                details = {key: value[key] for key in keys if key in value}
                details["diagnostics_at"] = value["timestamp"]
                details["diagnostics_errors"] = {key: error for key, error in value["errors"].items()
                                                 if key in ("board", "periods", "database", "mounts")}
                next_diagnostics = started + 300
            value.update(details)
            value.pop("cpu_ticks", None)
            value.pop("netlink_sockets", None)
            with closing(database()) as db:
                store(db, value)
            cursor = next_cursor
            seen_hour = hour
            known_devices.update(value.get("wifi_seen", {}))
        except (sqlite3.Error, TypeError, AttributeError, ValueError):
            logging.exception("OpenWrt-gezondheidsmeting mislukt")
        time.sleep(max(5, INTERVAL - (time.monotonic() - started)))
