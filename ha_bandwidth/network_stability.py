"""Small, on-demand network measurements from the Home Assistant host."""

import ipaddress
import json
import logging
from math import ceil
import re
import socket
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from pathlib import Path
from statistics import mean
from urllib.parse import urlsplit

import nextdns_probe

MODES = {"current": 8, "quick": 15, "extended": 60, "jitter": 120, "loaded": 8}
SAMPLE_INTERVALS = {"jitter": 0.25, "loaded": 0.25}
HISTORY_LIMIT = 30
CURRENT_MAX_AGE = 300
BACKGROUND_INTERVAL = 300
BACKGROUND_LIMIT = 288
LOAD_INTERVAL = .25
LOAD_SECONDS = 8
LOAD_STREAMS = 2
DOWNLOAD_BYTES = 32 * 1024 * 1024
UPLOAD_BYTES = 16 * 1024 * 1024
INTERNET = {"cloudflare": "1.1.1.1", "quad9": "9.9.9.9"}
DNS_NAMES = nextdns_probe.DNS_NAMES
DNS_PROBE = """
import socket
import sys
import time

started = time.monotonic()
socket.getaddrinfo(sys.argv[1], None)
print((time.monotonic() - started) * 1000)
"""
PING_COUNTS = re.compile(r"(\d+) packets transmitted, (\d+) (?:packets )?received")
PING_RTT = re.compile(r"\b(icmp_)?seq=(\d+)\b[^\n]*?\btime[=<]([\d.]+)\s*ms")


def now():
    return datetime.now(UTC).isoformat(timespec="seconds")


def router_target(openwrt_url):
    try:
        hostname = urlsplit(openwrt_url.strip()).hostname
    except ValueError:
        hostname = None
    if hostname and re.fullmatch(r"[a-zA-Z0-9:._%\-]+", hostname) and not hostname.startswith("-"):
        return hostname
    try:
        result = subprocess.run(["ip", "-j", "-4", "route", "show", "default"],
                                capture_output=True, text=True, timeout=2, check=True)
        routes = sorted(json.loads(result.stdout), key=lambda route: route.get("metric", 0))
        for route in routes:
            if route.get("gateway"):
                return str(ipaddress.IPv4Address(route["gateway"]))
    except (OSError, ValueError, subprocess.SubprocessError):
        pass
    return None


def percentile_95(values):
    ordered = sorted(values)
    return round(ordered[ceil(0.95 * len(ordered)) - 1], 2) if ordered else None


def longest_loss(samples):
    longest = consecutive = 0
    for sample in samples:
        consecutive = consecutive + 1 if sample is None else 0
        longest = max(longest, consecutive)
    return longest


def measure_ping(address, count, interval=1):
    deadline = ceil(count * interval) + 3
    try:
        result = subprocess.run(["ping", "-n", "-c", str(count), "-i", str(interval), "-W", "2",
                                 "-w", str(deadline), address],
                                capture_output=True, text=True, timeout=deadline + 2)
    except (OSError, subprocess.TimeoutExpired):
        return None
    totals = PING_COUNTS.search(result.stdout)
    if not totals:
        return None
    sent, received = map(int, totals.groups())
    if sent == 0:
        return None
    # BusyBox counts from zero, iputils labels its first packet icmp_seq=1.
    indexed = {int(seq) - bool(iputils): float(ms) for iputils, seq, ms in PING_RTT.findall(result.stdout)}
    series = [indexed.get(seq) for seq in range(sent)]
    samples = [value for value in series if value is not None]
    differences = [abs(current - previous) for previous, current in zip(series, series[1:])
                   if previous is not None and current is not None]
    return {
        "sent": sent, "received": received, "loss_pct": round((sent - received) * 100 / sent, 1),
        "avg_ms": round(mean(samples), 2) if samples else None,
        "max_ms": round(max(samples), 2) if samples else None,
        "p95_ms": percentile_95(samples),
        "jitter_ms": round(mean(differences), 2) if differences else None,
        "jitter_p95_ms": percentile_95(differences),
        "max_loss_burst": longest_loss(series) if len(samples) == received else None,
        "samples_ms": series,
    }


def load_transfer(direction, payload):
    down = direction == "download"
    endpoint = "https://speed.cloudflare.com/__down?bytes=" + str(DOWNLOAD_BYTES) if down else "https://speed.cloudflare.com/__up"
    command = ["curl", "-q", "--proto", "=https", "--silent", "--output", "/dev/null",
               "--connect-timeout", "3", "--max-time", str(LOAD_SECONDS),
               "--write-out", "%{http_code} %{time_pretransfer} %{time_starttransfer} %{time_posttransfer} "
               "%{time_total} %{size_download} %{size_upload}"]
    command += ["--max-filesize", str(DOWNLOAD_BYTES)] if down else ["--data-binary", "@" + str(payload)]
    started = time.monotonic()
    try:
        result = subprocess.run([*command, endpoint], capture_output=True, text=True, timeout=LOAD_SECONDS + 2)
        code, ready, first, last_sent, elapsed, received, sent = result.stdout.split()
        begin = float(first if down else ready)
        end = float(elapsed) if down else float(last_sent) or float(elapsed)
        size = int(received if down else sent)
        if result.returncode not in (0, 28) or (code != "200" and not (not down and result.returncode == 28 and code == "000")):
            return None
        if not (0 <= begin < end and size > 0):
            return None
        return started + begin, started + end, size
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


def load_phase(direction, targets, payload):
    def timed_ping(target):
        started = time.monotonic()
        ping = measure_ping(target["address"], round(LOAD_SECONDS / LOAD_INTERVAL), LOAD_INTERVAL)
        return started, ping

    with ThreadPoolExecutor(max_workers=LOAD_STREAMS + len(targets)) as pool:
        transfers = [pool.submit(load_transfer, direction, payload) for _ in range(LOAD_STREAMS)]
        probes = {target["id"]: pool.submit(timed_ping, target) for target in targets if target["address"]}
        windows = [window for future in transfers if (window := future.result()) is not None]
        results = {}
        for target, future in probes.items():
            started, ping = future.result()
            if not ping or not windows:
                continue
            samples = [value for index, value in enumerate(ping["samples_ms"]) if any(
                begin <= started + index * LOAD_INTERVAL <= end for begin, end, _ in windows)]
            replies = [value for value in samples if value is not None]
            results[target] = {"samples": len(samples), "replies": len(replies),
                               "p95_ms": percentile_95(replies) if len(replies) >= 4 else None}
    duration = max((end for _, end, _ in windows), default=0) - min((begin for begin, _, _ in windows), default=0)
    total = sum(size for _, _, size in windows)
    return {"targets": results, "bytes": total, "mbps": round(total * 8 / duration / 1e6, 1) if duration else None}


def loaded_latency(targets, directory):
    with tempfile.TemporaryDirectory(dir=directory) as temp:
        payload = Path(temp) / "upload"
        with payload.open("wb") as file:
            file.truncate(UPLOAD_BYTES)
        return {direction: load_phase(direction, targets, payload) for direction in ("download", "upload")}


def measure_tcp_ms(address):
    started = time.monotonic()
    try:
        with socket.create_connection((address, 443), timeout=2):
            return round((time.monotonic() - started) * 1000, 2)
    except OSError:
        return None


def measure_tcp(address):
    return measure_tcp_ms(address) is not None


def probe_dns(name):
    try:
        result = subprocess.run([sys.executable, "-c", DNS_PROBE, name],
                                capture_output=True, text=True, timeout=3, check=True)
        return float(result.stdout)
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


HTTPS_PROBE = """
import http.client
import sys
import time
started = time.monotonic()
connection = http.client.HTTPSConnection(sys.argv[1], timeout=3)
try:
    connection.request("HEAD", "/")
    response = connection.getresponse()
    print(response.status, round((time.monotonic() - started) * 1000, 2))
finally:
    connection.close()
"""


def measure_https(host):
    try:
        result = subprocess.run([sys.executable, "-c", HTTPS_PROBE, host],
                                capture_output=True, text=True, timeout=6, check=True)
        status, elapsed = result.stdout.split()
        return {"status": int(status), "ms": float(elapsed)}
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


def health_connectivity(openwrt_url, pool):
    address = router_target(openwrt_url)
    router = pool.submit(measure_ping, address, 4) if address else None
    internet = {name: pool.submit(measure_tcp_ms, address) for name, address in INTERNET.items()}
    dns = pool.submit(probe_dns, DNS_NAMES[0])
    microsoft = {name: pool.submit(measure_https, host) for name, host in
                 (("graph", "graph.microsoft.com"), ("onedrive", "onedrive.live.com"))}
    ping = router.result() if router else None
    dns_ms = dns.result()
    times = {name: probe.result() for name, probe in internet.items()}
    fastest = min((name for name, value in times.items() if value is not None),
                  key=times.__getitem__, default=None)
    return {"router_ping": None if ping is None else ping["received"] > 0,
            "router_ping_ms": None if ping is None else ping["avg_ms"],
            "router_jitter_ms": None if ping is None else ping["jitter_ms"],
            "router_loss_pct": None if ping is None else ping["loss_pct"],
            "internet_tcp": fastest is not None, "internet_tcp_ms": times.get(fastest),
            "internet_target": fastest, "dns": dns_ms is not None, "dns_ms": dns_ms,
            **{name + "_https_ms": result["ms"] if result else None for name, future in microsoft.items()
               for result in [future.result()]},
            **{name + "_https": future.result() is not None for name, future in microsoft.items()}}


def measure_dns(count):
    samples = []
    # A subprocess gives the system resolver a hard deadline even if its own retries take longer.
    for index in range(3):
        for name in DNS_NAMES:
            sample = probe_dns(name)
            if sample is not None:
                samples.append(sample)
        if index < 2:
            time.sleep(count // 3)
    return {"sent": 3 * len(DNS_NAMES), "received": len(samples),
            "avg_ms": round(mean(samples), 1) if samples else None,
            "max_ms": round(max(samples), 1) if samples else None}


def recommendations(targets, dns):
    router, *wan = targets
    local = router["ping"]
    internet = [target["ping"] for target in wan]
    tcp_works = any(target["tcp"] for target in wan)
    advice = []
    if local is None or local["received"] == 0:
        advice.append("router_missing")
    if local and local["received"] and (local["loss_pct"] > 0 or (local["jitter_ms"] or 0) >= 10
                                        or (local["max_ms"] or 0) >= 30):
        advice.append("lan_unstable")

    if all(target is None or target["received"] == 0 for target in internet):
        advice.append("icmp_unavailable" if tcp_works else "internet_unreachable")
    else:
        flags = [target is not None and target["received"] > 0 and (
            target["loss_pct"] > 0 or (target["jitter_ms"] or 0) >= 20 or (target["max_ms"] or 0) >= 150
        ) for target in internet]
        if all(flags):
            advice.append("wan_unstable")
        elif any(flags) or any(target is None or target["received"] == 0 for target in internet):
            advice.append("one_target")

    ip_works = tcp_works or any(target and target["received"] for target in internet)
    if ip_works and dns["received"] < dns["sent"]:
        advice.append("dns_failed")
    elif dns["received"] < dns["sent"]:
        advice.append("dns_and_internet")
    elif (dns["max_ms"] or 0) >= 500:
        advice.append("dns_slow")
    if advice:
        return advice
    return ["stable"]


def measure_nextdns(profile, method, address, duration, origin):
    try:
        result = subprocess.run([sys.executable, nextdns_probe.__file__, profile, method, address, str(duration), str(origin)],
                                capture_output=True, text=True, timeout=duration + 14, check=True)
        return json.loads(result.stdout)
    except (OSError, ValueError, subprocess.SubprocessError):
        failed = {"method": method, "sent": 3 * len(DNS_NAMES), "received": 0, "avg_ms": None, "max_ms": None}
        if address:
            failed["address"] = address
        return failed


def run_measurement(openwrt_url, seconds, profile="", ipv4=None, interval=1):
    router = router_target(openwrt_url)
    count = round(seconds / interval)
    origin = time.monotonic()
    with ThreadPoolExecutor(max_workers=12) as pool:
        gateway = pool.submit(measure_ping, router, count, interval) if router else None
        pings = {name: pool.submit(measure_ping, address, count, interval) for name, address in INTERNET.items()}
        tcp = {name: pool.submit(measure_tcp, address) for name, address in INTERNET.items()}
        dns_result = pool.submit(measure_dns, seconds)
        nextdns = [pool.submit(measure_nextdns, profile, method, "", seconds, origin)
                   for method in nextdns_probe.METHODS] if profile else []
        nextdns += [pool.submit(measure_nextdns, "", method, address, seconds, origin)
                    for method, address in (ipv4 or {}).items()]
        targets = [{"id": "router", "address": router, "ping": gateway.result() if gateway else None}]
        targets.extend({"id": name, "address": address, "ping": pings[name].result(), "tcp": tcp[name].result()}
                       for name, address in INTERNET.items())
        dns = dns_result.result()
        protocols = [future.result() for future in nextdns]
    advice = recommendations(targets, dns)
    if profile:
        doh, dot, *_ = protocols
        system_ok = dns["received"] == dns["sent"]
        doh_ok = doh["received"] == doh["sent"]
        if not system_ok and doh_ok:
            advice.append("nextdns_system")
        if system_ok and not doh_ok:
            advice.append("nextdns_doh")
        if doh_ok and dot["received"] < dot["sent"]:
            advice.append("nextdns_dot")
        if len(advice) > 1 and advice[0] == "stable":
            advice.pop(0)
    return {"targets": targets, "dns": dns, "nextdns": protocols, "advice": advice, "sample_interval": interval}


def passive_incidents(entry, history):
    traffic = entry.get("traffic") or {}
    if traffic.get("kind") not in ("openwrt", "modem"):
        return []
    def rate(record):
        data = record.get("traffic") or {}
        if data.get("kind") != traffic.get("kind"):
            return None
        values = [data.get("rx_bps"), data.get("tx_bps")]
        return max(values) if all(isinstance(v, (int, float)) for v in values) else None

    current = rate(entry)
    if current is None or current < 10_000_000:
        return []
    quiet = [row for row in history if (speed := rate(row)) is not None and speed < 1_000_000]
    if len(quiet) < 3:
        return []
    targets = entry.get("targets", {})
    local = targets.get("router", {}).get("p95_ms")
    if local is None or local > 30:
        return []
    elevated = 0
    for name in INTERNET:
        value = targets.get(name, {}).get("p95_ms")
        baseline = [row.get("targets", {}).get(name, {}).get("p95_ms") for row in quiet]
        baseline = [v for v in baseline if isinstance(v, (int, float))]
        if value is not None and len(baseline) >= 3 and value >= min(baseline) + 40:
            elevated += 1
    return ["possible_bufferbloat"] if elevated == len(INTERNET) else []


class NetworkStability:
    def __init__(self, path):
        self.path = path
        self.background_path = path.with_name("network-background.json")
        self.lock = threading.Lock()
        self.active = None
        self.error = None
        self.history = self.read_history(path, HISTORY_LIMIT)
        self.background = self.read_history(self.background_path, BACKGROUND_LIMIT)

    @staticmethod
    def read_history(path, limit):
        try:
            history = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(history, list) or not all(isinstance(entry, dict) for entry in history):
                raise ValueError("Invalid network stability history")
            return history[:limit]
        except FileNotFoundError:
            return []
        except (OSError, ValueError):
            logging.warning("Geschiedenis van netwerktesten kon niet worden gelezen")
            return []

    @staticmethod
    def write_history(path, records):
        with tempfile.TemporaryDirectory(dir=path.parent) as directory:
            staging = Path(directory) / path.name
            staging.write_text(json.dumps(records), encoding="utf-8")
            staging.replace(path)

    def recent_background(self):
        cutoff = (datetime.now(UTC) - timedelta(days=1)).isoformat()
        with self.lock:
            return [entry for entry in self.background if entry.get("started_at", "") >= cutoff]

    def monitor(self, router_url, traffic):
        while True:
            self.start("background", router_url, traffic=traffic)
            time.sleep(BACKGROUND_INTERVAL)

    def snapshot(self):
        with self.lock:
            return {"active": self.active, "history": list(self.history), "error": self.error}

    def start(self, mode, openwrt_url, profile="", ipv4=None, *, traffic=None):
        with self.lock:
            if self.active:
                return False
            if mode == "current" and self.history:
                finished = self.history[0].get("finished_at", "")
                try:
                    age = (datetime.now(UTC) - datetime.fromisoformat(finished)).total_seconds()
                except (TypeError, ValueError):
                    age = CURRENT_MAX_AGE
                if age < CURRENT_MAX_AGE:
                    return False
            run = {"mode": mode, "started_at": now()}
            worker = threading.Thread(target=self._run, args=(run, openwrt_url, profile, ipv4, traffic), daemon=True)
            worker.start()
            self.active = run
            if mode != "background":
                self.error = None
            return True

    def _run(self, run, openwrt_url, profile, ipv4, traffic):
        try:
            mode = run["mode"]
            if mode == "background":
                result = run_measurement(openwrt_url, 8)
                entry = {**run, "targets": {target["id"]: {key: value for key, value in target["ping"].items()
                                                          if key in ("p95_ms", "loss_pct", "jitter_ms")} for target in result["targets"]
                                             if target["ping"]}, "advice": result["advice"], "traffic": traffic()}
                cutoff = (datetime.now(UTC) - timedelta(days=1)).isoformat()
                with self.lock:
                    incidents = passive_incidents(entry, self.background)
                    if incidents:
                        entry["advice"] = [code for code in entry["advice"] if code != "stable"] + incidents
                    records = [entry, *[item for item in self.background if item.get("started_at", "") >= cutoff]][:BACKGROUND_LIMIT]
                    self.write_history(self.background_path, records)
                    self.background = records
                return
            result = run_measurement(openwrt_url, MODES[mode], profile, ipv4, SAMPLE_INTERVALS.get(mode, 1))
            if mode == "loaded":
                result["under_load"] = loaded_latency(result["targets"], self.path.parent)
            entry = {**run, **result, "finished_at": now()}
            with self.lock:
                records = [entry, *self.history[:HISTORY_LIMIT - 1]]
                self.write_history(self.path, records)
                self.history = records
        except Exception:
            logging.exception("Netwerktest of opslag is mislukt")
            if run["mode"] != "background":
                with self.lock:
                    self.error = "failed"
        finally:
            with self.lock:
                self.active = None
