import subprocess
import socket
import tempfile
import threading
import time
import unittest
from io import BytesIO
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import Mock, patch

import network_stability as stability
import nextdns_probe


class NetworkStabilityTest(unittest.TestCase):
    def test_passive_bufferbloat_requires_wan_traffic_and_baseline(self):
        def entry(rate, latency):
            return {"traffic": {"kind": "openwrt", "rx_bps": 0, "tx_bps": rate},
                    "targets": {"router": {"p95_ms": 2},
                                **{name: {"p95_ms": latency} for name in stability.INTERNET}}}
        quiet = [entry(1000, 10) for _ in range(3)]
        self.assertEqual(stability.passive_incidents(entry(20_000_000, 80), quiet),
                         ["possible_bufferbloat"])
        self.assertEqual(stability.passive_incidents(entry(20_000_000, 80), []), [])
        self.assertEqual(stability.passive_incidents(entry(20_000_000, 15), quiet), [])

    def test_load_phase_compares_only_pings_that_overlap_transfer(self):
        target = {"id": "router", "address": "192.168.1.1"}
        samples = [90, 90, 10, 11, None, 12, 14, 99]
        with (patch.object(stability, "load_transfer", return_value=(100.5, 101.5, 4_000_000)),
              patch.object(stability, "measure_ping", return_value={"samples_ms": samples}),
              patch.object(stability.time, "monotonic", return_value=100)):
            result = stability.load_phase("download", [target], None)
        self.assertEqual(result["targets"]["router"], {"samples": 5, "replies": 4, "p95_ms": 14})
        self.assertEqual(result["mbps"], 64)

    def test_upload_window_ends_when_last_byte_is_sent(self):
        output = "200 0.1 3.9 1.6 4.0 0 64000"
        with (patch.object(stability.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, output)) as process,
              patch.object(stability.time, "monotonic", return_value=100)):
            self.assertEqual(stability.load_transfer("upload", Path("test-upload")), (100.1, 101.6, 64000))
        self.assertIn("https://speed.cloudflare.com/__up", process.call_args.args[0])

    def test_background_data_is_persisted_separately_and_expires(self):
        ping = {"p95_ms": 13, "loss_pct": 5, "jitter_ms": 2, "samples_ms": [13]}
        result = {"targets": [{"id": "router", "ping": ping}], "advice": ["lan_unstable"]}
        with tempfile.TemporaryDirectory() as tmp, patch.object(stability, "run_measurement", return_value=result):
            path = Path(tmp) / "network-stability.json"
            monitor = stability.NetworkStability(path)
            monitor.background = [{"started_at": (datetime.now(UTC) - timedelta(days=2)).isoformat()}]
            started = stability.now()
            monitor._run({"mode": "background", "started_at": started}, "", "", {}, lambda: {"rx_bps": 8000})
            saved = stability.NetworkStability(path).recent_background()
            self.assertEqual(len(saved), 1)
            self.assertEqual(saved[0]["traffic"]["rx_bps"], 8000)
            self.assertNotIn("samples_ms", saved[0]["targets"]["router"])
            self.assertEqual(monitor.snapshot()["history"], [])

    def test_wifi_deltas_and_transitions(self):
        from monitor import wifi_diagnostics

        mac = "01:02:03:04:05:06"
        hosts = {"192.168.1.45": {"mac": mac, "name": "Telefoon"}}
        first = datetime.now(UTC)
        link = {"connection": "Wifi 5 GHz", "port": "wlan0-ap0", "ssid": "wifi",
                "wireless": {"signal": -63, "noise": -95, "tx_retries": 40}}
        history, report = wifi_diagnostics({mac: link}, hosts, {}, first)
        self.assertIsNone(report["devices"][0]["tx_retries"])
        history, report = wifi_diagnostics({mac: {**link, "wireless": {**link["wireless"], "tx_retries": 51}}},
                                           hosts, history, first + timedelta(seconds=30))
        self.assertEqual(report["devices"][0]["tx_retries"], 11)
        history, report = wifi_diagnostics({mac: {**link, "connection": "Via mesh", "port": "wlan1-mesh0"}},
                                           hosts, history, first + timedelta(seconds=60))
        self.assertEqual(report["devices"][0]["changes"][0]["to"], "wlan1-mesh0")
        self.assertIsNone(report["devices"][0]["tx_retries"])

    def test_ping_loss_and_jitter_only_use_consecutive_replies(self):
        output = """64 bytes from 1.1.1.1: seq=0 ttl=60 time=9.0 ms
64 bytes from 1.1.1.1: seq=1 ttl=60 time=13.0 ms
64 bytes from 1.1.1.1: seq=3 ttl=60 time=30.0 ms
4 packets transmitted, 3 packets received, 25% packet loss
"""
        with patch.object(stability.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, output)):
            ping = stability.measure_ping("1.1.1.1", 4)
        self.assertEqual(ping, {"sent": 4, "received": 3, "loss_pct": 25,
                                "avg_ms": 17.33, "max_ms": 30, "p95_ms": 30, "jitter_ms": 4,
                                "jitter_p95_ms": 4, "max_loss_burst": 1,
                                "samples_ms": [9, 13, None, 30]})

    def test_subsecond_ping_deadline_and_burst_with_missing_replies(self):
        output = """64 bytes from 1.1.1.1: icmp_seq=1 ttl=60 time=10.0 ms
64 bytes from 1.1.1.1: icmp_seq=2 ttl=60 time=12.0 ms
64 bytes from 1.1.1.1: icmp_seq=5 ttl=60 time=72.0 ms
7 packets transmitted, 3 received
"""
        with patch.object(stability.subprocess, "run", return_value=subprocess.CompletedProcess([], 1, output)) as run:
            ping = stability.measure_ping("1.1.1.1", 7, 0.25)
        self.assertEqual(run.call_args.args[0][4:6], ["-i", "0.25"])
        self.assertEqual(ping["max_loss_burst"], 2)
        self.assertEqual(ping["jitter_p95_ms"], 2)
        self.assertEqual(stability.percentile_95(list(range(1, 101))), 95)

    def test_iputils_samples_start_at_one(self):
        output = "64 bytes from 1.1.1.1: icmp_seq=1 ttl=60 time=1.5 ms\n2 packets transmitted, 1 received"
        with patch.object(stability.subprocess, "run", return_value=subprocess.CompletedProcess([], 1, output)):
            self.assertEqual(stability.measure_ping("1.1.1.1", 2)["samples_ms"], [1.5, None])

    def test_nextdns_probes_require_valid_dns_answers(self):
        query = nextdns_probe.dns_query("example.com.")
        answer = query[:2] + b"\x81\x80\x00\x01\x00\x01\x00\x00\x00\x00" + query[12:]
        answer += b"\xc0\x0c\x00\x01\x00\x01\x00\x00\x00\x3c\x00\x04\xc0\x00\x02\x01"
        self.assertTrue(nextdns_probe.answer_ok(query, answer))
        self.assertFalse(nextdns_probe.answer_ok(query, answer[:len(query)]))
        self.assertFalse(nextdns_probe.answer_ok(query, answer[:3] + b"\x83" + answer[4:]))
        self.assertEqual(nextdns_probe.profile_id(" AB12CD "), "ab12cd")
        self.assertEqual(nextdns_probe.profile_id("file://bad"), "")
        self.assertEqual(nextdns_probe.endpoints("ab12cd"), {
            "doh": "dns.nextdns.io", "dot": "ab12cd.dns.nextdns.io",
            "ipv6_primary": "2a07:a8c0::ab:12cd", "ipv6_secondary": "2a07:a8c1::ab:12cd",
        })

    def test_ipv4_queries_use_each_configured_udp_address(self):
        for method, address in {"ipv4_primary": "45.90.28.101", "ipv4_secondary": "45.90.30.101"}.items():
            with self.subTest(method=method), patch.object(nextdns_probe.socket, "socket") as factory:
                connection = factory.return_value.__enter__.return_value
                query = nextdns_probe.dns_query("example.com.")
                nextdns_probe.exchange(method, address, "", query)
                factory.assert_called_once_with(socket.AF_INET, socket.SOCK_DGRAM)
                connection.connect.assert_called_once_with((address, 53))
                connection.send.assert_called_once_with(query)

    def test_ipv4_measurement_does_not_require_an_encrypted_profile(self):
        ping = {"received": 15, "loss_pct": 0, "max_ms": 10, "jitter_ms": 2}
        lookup = {"sent": 2, "received": 2, "max_ms": 20}
        ipv4 = {"ipv4_primary": "45.90.28.101", "ipv4_secondary": "45.90.30.101"}
        with (patch.object(stability, "router_target", return_value="192.168.1.1"),
              patch.object(stability, "measure_ping", return_value=ping),
              patch.object(stability, "measure_tcp", return_value=True),
              patch.object(stability, "measure_dns", return_value=lookup),
              patch.object(stability, "measure_nextdns", side_effect=lambda _profile, method, address, _duration, _origin:
                           {**lookup, "method": method, "address": address}) as probe):
            result = stability.run_measurement("", 15, ipv4=ipv4)
        self.assertEqual(probe.call_count, 2)
        self.assertEqual({row["method"]: row["address"] for row in result["nextdns"]}, ipv4)

    def test_advice_compares_home_assistant_dns_with_nextdns(self):
        ping = {"received": 15, "loss_pct": 0, "max_ms": 10, "jitter_ms": 2}
        lookup = {"sent": 2, "received": 2, "max_ms": 20}
        with (patch.object(stability, "router_target", return_value="192.168.1.1"),
              patch.object(stability, "measure_ping", return_value=ping),
              patch.object(stability, "measure_tcp", return_value=True),
              patch.object(stability, "measure_dns", return_value={**lookup, "received": 1}),
              patch.object(stability, "measure_nextdns", side_effect=lambda _profile, method, *_args:
                           {**lookup, "method": method}) as probe):
            result = stability.run_measurement("", 15, "ab12cd")
        self.assertEqual(probe.call_count, 4)
        self.assertEqual([target["id"] for target in result["targets"]], ["router", "cloudflare", "quad9"])
        self.assertEqual(result["advice"], ["dns_failed", "nextdns_system"])

    def test_nextdns_records_timed_samples_and_preserves_failed_queries(self):
        monotonic = iter([0, 0.1, 0.2, 0.3, 4, 4.1, 4.2, 4.3, 4.45, 8, 8.1, 8.2, 8.3, 8.4])
        with (patch.object(nextdns_probe.time, "monotonic", side_effect=lambda: next(monotonic)),
              patch.object(nextdns_probe, "exchange", side_effect=[b"ok", OSError(), b"ok", b"ok", b"ok", b"ok"]),
              patch.object(nextdns_probe, "answer_ok", return_value=True)):
            report = nextdns_probe.probe("", "ipv4_primary", "45.90.28.101", 12, origin=0)
        self.assertEqual(report["sent"], 6)
        self.assertEqual(report["received"], 5)
        self.assertIsNone(report["samples"][1]["ms"])
        self.assertEqual(report["samples"][-1]["elapsed_s"], 8.3)
        self.assertEqual(report["jitter_ms"], 33.3)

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

        def measure(_url, count, _profile, _ipv4, interval):
            release.wait(2)
            self.assertEqual(count, 60)
            self.assertEqual(interval, 1)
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
            self.assertFalse(monitor.start("current", ""))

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
            service.start.assert_called_with("extended", monitor.SETTINGS.get("openwrt_url", ""),
                                             monitor.load_app_settings().get("nextdns_profile", ""),
                                             monitor.load_app_settings().get("nextdns_ipv4", {}))

    def test_nextdns_profile_is_saved_and_can_be_cleared(self):
        import monitor

        with (patch.object(monitor, "load_app_settings", return_value={"retention_days": 60}),
              patch.object(monitor, "save_app_settings") as save):
            self.assertEqual(monitor.change_nextdns({"profile": "AB12CD"}), (200, {"nextdns_profile": "ab12cd", "nextdns_ipv4": {}}))
            save.assert_called_with({"retention_days": 60, "nextdns_profile": "ab12cd"})
            self.assertEqual(monitor.change_nextdns({"profile": ""}), (200, {"nextdns_profile": "", "nextdns_ipv4": {}}))
            save.assert_called_with({"retention_days": 60})
            self.assertEqual(monitor.change_nextdns({"profile": "https://example.com"})[0], 400)
            ipv4 = {"ipv4_primary": "45.90.28.101", "ipv4_secondary": "45.90.30.101"}
            self.assertEqual(monitor.change_nextdns({"profile": "", "ipv4": ipv4}),
                             (200, {"nextdns_profile": "", "nextdns_ipv4": ipv4}))
            save.assert_called_with({"retention_days": 60, "nextdns_ipv4": ipv4})
            self.assertEqual(monitor.change_nextdns({"profile": "", "ipv4": {"ipv4_primary": "127.0.0.1"}})[0], 400)

    def test_chunked_settings_body_from_ingress(self):
        import monitor

        data = b'{"profile":"ab12cd"}'
        request = Mock(headers={"Content-Type": "application/json", "Transfer-Encoding": "chunked"})
        request.receive_body = lambda sink, limit: monitor.Dashboard.receive_body(request, sink, limit)
        request.rfile = BytesIO(b"%x\r\n%s\r\n0\r\n\r\n" % (len(data), data))
        change = Mock(return_value=(200, {"nextdns_profile": "ab12cd"}))
        monitor.Dashboard.save_settings(request, change)
        change.assert_called_once_with({"profile": "ab12cd"})
        request.send_json_error.assert_not_called()
        request.rfile = BytesIO(b"401\r\n")
        monitor.Dashboard.save_settings(request, change)
        request.send_json_error.assert_called_once_with(400, "Ongeldig verzoek.")
