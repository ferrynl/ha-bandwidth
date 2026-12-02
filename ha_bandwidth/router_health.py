"""Read-only OpenWrt diagnostics and bounded history."""
import json
import logging
import sqlite3
import time
from contextlib import closing
from datetime import datetime
from http.client import HTTPException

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


def sample(router, wifi=None, *, diagnostics=True):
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
        result["errors"]["connection"] = str(exc)
        router.session = ""
        return result
    except PROBE_ERRORS as exc:
        result["errors"]["connection"] = str(exc)
        result["reachable"] = False
        router.session = ""
        return result
    result["reachable"] = True

    def read(key, obj, method, params):
        try:
            return router.call(url, router.session, obj, method, params)
        except PROBE_ERRORS as exc:
            result["errors"][key] = str(exc)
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

    if wifi and wifi.get("updated") and wifi.get("devices") is not None:
        age = result["timestamp"] - datetime.fromisoformat(wifi["updated"]).timestamp()
        if -1 <= age < 120 and wifi["devices"]:
            devices = wifi["devices"]
            result["wifi_clients"] = len(devices)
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
        result["errors"]["periods"] = str(exc)

    command = next((instance.get("command") for instance in instances
                    if isinstance(instance.get("command"), list)), [])
    options = {flag: value for flag, value in zip(command, command[1:]) if flag in ("-o", "-b")}
    directory = options.get("-o")
    result["netlink_buffer"] = number(options.get("-b"))
    if isinstance(directory, str) and directory.startswith("/"):
        result["database_directory"] = directory
        result["storage_temporary"] = directory.startswith(("/var/", "/tmp/")) or directory in ("/var", "/tmp")
        if directory in ("/etc/nlbwmon-data", "/var/lib/nlbwmon"):
            entries = read("database", "file", "list", {"path": directory}).get("entries")
            if isinstance(entries, list):
                files = [entry for entry in entries if entry.get("type") == "file"
                         and number(entry.get("size")) is not None and not entry.get("name", "").startswith(".")]
                result["database_bytes"] = sum(int(entry["size"]) for entry in files)

    logs = read("log", "file", "exec", {"command": "/sbin/logread", "params": ["-l", "50"]})
    if logs.get("code") == 0 and isinstance(logs.get("stdout"), str):
        result["log_matches"] = sum(
            "nlbwmon" in line.lower() and any(term in line.lower() for term in
                                             ("error", "failed", "buffer", "no space", "overrun"))
            for line in logs["stdout"].splitlines()
        )
    elif "log" not in result["errors"]:
        result["errors"]["log"] = "OpenWrt kon het logboek niet uitlezen."
    return result


def initialize(db):
    db.execute("CREATE TABLE IF NOT EXISTS router_health (timestamp INTEGER PRIMARY KEY, payload TEXT NOT NULL)")
    db.commit()


def store(db, value):
    with db:
        db.execute("INSERT OR REPLACE INTO router_health VALUES (?, ?)", (value["timestamp"], json.dumps(value)))
        db.execute("DELETE FROM router_health WHERE timestamp < ?", (value["timestamp"] - RETENTION,))


def history(db, hours=24):
    cutoff = int(time.time()) - hours * 3600
    rows = db.execute("SELECT payload FROM router_health WHERE timestamp BETWEEN ? AND ? ORDER BY timestamp",
                      (cutoff, int(time.time())))
    return [json.loads(row[0]) for row in rows]


def monitor(database, settings, wifi_status):
    router = OpenWrt(settings)
    previous, details = {}, {}
    next_diagnostics = 0
    keys = ("board", "periods", "netlink_buffer", "database_directory", "storage_temporary",
            "database_bytes", "log_matches")
    while True:
        started = time.monotonic()
        try:
            diagnostics = started >= next_diagnostics
            value = sample(router, wifi_status(), diagnostics=diagnostics)
            value["cpu_pct"] = cpu_usage(value, previous)
            previous = value.copy()
            if diagnostics and value["reachable"]:
                details = {key: value[key] for key in keys if key in value}
                details["diagnostics_at"] = value["timestamp"]
                details["diagnostics_errors"] = {key: error for key, error in value["errors"].items()
                                                 if key in ("board", "periods", "database", "log")}
                next_diagnostics = started + 300
            value.update(details)
            value.pop("cpu_ticks", None)
            with closing(database()) as db:
                store(db, value)
        except (sqlite3.Error, TypeError, AttributeError, ValueError):
            logging.exception("OpenWrt-gezondheidsmeting mislukt")
        time.sleep(max(5, INTERVAL - (time.monotonic() - started)))
