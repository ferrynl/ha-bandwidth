"""Small, on-demand network measurements from the Home Assistant host."""

import ipaddress
import json
import logging
import re
import socket
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path
from statistics import mean
from urllib.parse import urlsplit


MODES = {"quick": 15, "extended": 60}
HISTORY_LIMIT = 30
INTERNET = {"cloudflare": "1.1.1.1", "google": "8.8.8.8"}
DNS_NAMES = ("www.cloudflare.com.", "www.google.com.")
DNS_PROBE = """
import socket
import sys
import time

started = time.monotonic()
socket.getaddrinfo(sys.argv[1], None)
print((time.monotonic() - started) * 1000)
"""
PING_COUNTS = re.compile(r"(\d+) packets transmitted, (\d+) (?:packets )?received")
PING_RTT = re.compile(r"\b(?:icmp_)?seq=(\d+)\b[^\n]*?\btime[=<]([\d.]+)\s*ms")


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


def measure_ping(address, count):
    try:
        result = subprocess.run(["ping", "-n", "-c", str(count), "-i", "1", "-W", "2",
                                 "-w", str(count + 3), address],
                                capture_output=True, text=True, timeout=count + 5)
    except (OSError, subprocess.TimeoutExpired):
        return None
    totals = PING_COUNTS.search(result.stdout)
    if not totals:
        return None
    sent, received = map(int, totals.groups())
    if sent == 0:
        return None
    samples = {int(seq): float(ms) for seq, ms in PING_RTT.findall(result.stdout)}
    differences = [abs(ms - samples[seq - 1]) for seq, ms in samples.items() if seq - 1 in samples]
    return {
        "sent": sent, "received": received, "loss_pct": round((sent - received) * 100 / sent, 1),
        "avg_ms": round(mean(samples.values()), 2) if samples else None,
        "max_ms": round(max(samples.values()), 2) if samples else None,
        "jitter_ms": round(mean(differences), 2) if differences else None,
    }


def measure_tcp(address):
    try:
        with socket.create_connection((address, 443), timeout=2):
            return True
    except OSError:
        return False


def measure_dns(count):
    samples = []
    # A subprocess gives the system resolver a hard deadline even if its own retries take longer.
    for index in range(3):
        for name in DNS_NAMES:
            try:
                result = subprocess.run([sys.executable, "-c", DNS_PROBE, name],
                                        capture_output=True, text=True, timeout=3, check=True)
                samples.append(float(result.stdout))
            except (OSError, ValueError, subprocess.SubprocessError):
                continue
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


def run_measurement(openwrt_url, count):
    router = router_target(openwrt_url)
    with ThreadPoolExecutor(max_workers=6) as pool:
        gateway = pool.submit(measure_ping, router, count) if router else None
        pings = {name: pool.submit(measure_ping, address, count) for name, address in INTERNET.items()}
        tcp = {name: pool.submit(measure_tcp, address) for name, address in INTERNET.items()}
        dns_result = pool.submit(measure_dns, count)
        targets = [{"id": "router", "address": router, "ping": gateway.result() if gateway else None}]
        targets.extend({"id": name, "address": address, "ping": pings[name].result(), "tcp": tcp[name].result()}
                       for name, address in INTERNET.items())
        dns = dns_result.result()
    return {"targets": targets, "dns": dns, "advice": recommendations(targets, dns)}


class NetworkStability:
    def __init__(self, path):
        self.path = path
        self.lock = threading.Lock()
        self.active = None
        self.error = None
        try:
            history = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(history, list) or not all(isinstance(entry, dict) for entry in history):
                raise ValueError("Invalid network stability history")
            self.history = history[:HISTORY_LIMIT]
        except FileNotFoundError:
            self.history = []
        except (OSError, ValueError):
            logging.warning("Geschiedenis van netwerktesten kon niet worden gelezen")
            self.history = []

    def snapshot(self):
        with self.lock:
            return {"active": self.active, "history": list(self.history), "error": self.error}

    def start(self, mode, openwrt_url):
        with self.lock:
            if self.active:
                return False
            run = {"mode": mode, "started_at": now()}
            worker = threading.Thread(target=self._run, args=(run, openwrt_url), daemon=True)
            worker.start()
            self.active = run
            self.error = None
            return True

    def _run(self, run, openwrt_url):
        try:
            result = run_measurement(openwrt_url, MODES[run["mode"]])
            entry = {**run, **result, "finished_at": now()}
            with self.lock:
                self.history = [entry, *self.history[:HISTORY_LIMIT - 1]]
                with tempfile.TemporaryDirectory(dir=self.path.parent) as directory:
                    staging = Path(directory) / self.path.name
                    staging.write_text(json.dumps(self.history), encoding="utf-8")
                    staging.replace(self.path)
        except Exception:
            logging.exception("Netwerktest of opslag is mislukt")
            with self.lock:
                self.error = "failed"
        finally:
            with self.lock:
                self.active = None
