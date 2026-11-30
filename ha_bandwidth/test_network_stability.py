import subprocess
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import network_stability as stability


class NetworkStabilityTest(unittest.TestCase):
    def test_ping_loss_and_jitter_only_use_consecutive_replies(self):
        output = """64 bytes from 1.1.1.1: seq=0 ttl=60 time=9.0 ms
64 bytes from 1.1.1.1: seq=1 ttl=60 time=13.0 ms
64 bytes from 1.1.1.1: seq=3 ttl=60 time=30.0 ms
4 packets transmitted, 3 packets received, 25% packet loss
"""
        with patch.object(stability.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, output)):
            ping = stability.measure_ping("1.1.1.1", 4)
        self.assertEqual(ping, {"sent": 4, "received": 3, "loss_pct": 25,
                                "avg_ms": 17.33, "max_ms": 30, "jitter_ms": 4})

    def test_ping_with_no_answers_is_different_from_probe_failure(self):
        with patch.object(stability.subprocess, "run") as run:
            run.return_value = subprocess.CompletedProcess([], 1, "15 packets transmitted, 0 received")
            ping = stability.measure_ping("1.1.1.1", 15)
            self.assertEqual(ping["loss_pct"], 100)
            self.assertIsNone(ping["jitter_ms"])
            run.return_value = subprocess.CompletedProcess([], 2, "", "ping: permission denied")
            self.assertIsNone(stability.measure_ping("1.1.1.1", 15))

    def test_default_gateway_uses_lowest_metric(self):
        output = '[{"gateway":"192.168.1.2","metric":100},{"gateway":"192.168.1.1","metric":10}]'
        with patch.object(stability.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, output)) as run:
            self.assertEqual(stability.router_target(""), "192.168.1.1")
            self.assertEqual(stability.router_target(" http://openwrt.lan:8080/ "), "openwrt.lan")
            run.assert_called_once()

    def test_advice_distinguishes_dns_failure_icmp_filtering_and_wan_loss(self):
        clean = {"received": 15, "loss_pct": 0, "jitter_ms": 1, "max_ms": 12}
        lossy = {**clean, "received": 12, "loss_pct": 20}
        dead = {**clean, "received": 0, "loss_pct": 100}
        dns = {"sent": 6, "received": 6, "max_ms": 55}
        router = {"ping": clean}

        def advise(a, b, resolver=dns, tcp=True):
            return stability.recommendations([router, {"ping": a, "tcp": tcp}, {"ping": b, "tcp": False}], resolver)

        self.assertEqual(advise(clean, clean), ["stable"])
        self.assertEqual(advise(dead, dead), ["icmp_unavailable"])
        self.assertEqual(advise(dead, dead, tcp=False), ["internet_unreachable"])
        self.assertEqual(advise(clean, lossy), ["one_target"])
        self.assertEqual(advise(lossy, lossy), ["wan_unstable"])
        self.assertEqual(advise(clean, clean, {**dns, "received": 4}, tcp=False), ["dns_failed"])
        self.assertEqual(advise(dead, dead, {**dns, "received": 0}, tcp=False),
                         ["internet_unreachable", "dns_and_internet"])

    def test_one_run_at_a_time_and_history_survives_restart(self):
        release = threading.Event()
        result = {"advice": ["stable"], "targets": [], "dns": {}}

        def measure(_url, count):
            release.wait(2)
            self.assertEqual(count, 60)
            return result

        with tempfile.TemporaryDirectory() as tmp, patch.object(stability, "run_measurement", side_effect=measure):
            path = Path(tmp) / "stability.json"
            monitor = stability.NetworkStability(path)
            self.assertTrue(monitor.start("extended", ""))
            self.assertFalse(monitor.start("quick", ""))
            self.assertEqual(monitor.snapshot()["active"]["mode"], "extended")
            release.set()
            deadline = time.monotonic() + 2
            while monitor.snapshot()["active"] and time.monotonic() < deadline:
                time.sleep(0.01)
            saved = monitor.snapshot()
            self.assertIsNone(saved["active"])
            self.assertIsNone(saved["error"])
            self.assertEqual(saved["history"][0]["advice"], ["stable"])
            self.assertEqual(stability.NetworkStability(path).snapshot()["history"], saved["history"])

    def test_ingress_api_requires_header_and_valid_mode(self):
        import monitor

        request = Mock(path="/api/network-stability?mode=extended", client_address=("127.0.0.1", 1))
        request.headers = {"X-HA-Bandwidth-Stability": "1"}
        with patch.object(monitor, "STABILITY") as service:
            monitor.Dashboard.do_POST(request)
            request.send_error.assert_called_once_with(403)
            request.client_address = ("172.30.32.2", 1)
            request.headers = {}
            monitor.Dashboard.do_POST(request)
            self.assertEqual(request.send_error.call_count, 2)
            service.start.assert_not_called()

            request.headers = {"X-HA-Bandwidth-Stability": "1"}
            request.path = "/api/network-stability?mode=invalid"
            monitor.Dashboard.do_POST(request)
            self.assertEqual(request.send_json_error.call_args.args[0], 400)
            service.start.assert_not_called()

            request.path = "/api/network-stability?mode=extended"
            service.start.return_value = False
            monitor.Dashboard.do_POST(request)
            self.assertEqual(request.send_json_error.call_args.args[0], 409)
            service.start.return_value = True
            monitor.Dashboard.do_POST(request)
            self.assertEqual(request.reply.call_args.args[2], 202)
            service.start.assert_called_with("extended", monitor.SETTINGS.get("openwrt_url", ""))
