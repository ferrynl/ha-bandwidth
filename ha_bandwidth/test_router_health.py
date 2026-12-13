import sqlite3
import time
import unittest
from contextlib import closing
from datetime import datetime, timezone

import router_health
from openwrt import AccessDenied


class Router:
    settings = {"openwrt_url": "http://192.168.1.1"}
    session = "test"

    def login(self, url):
        self.session = "renewed"

    def call(self, url, session, obj, method, params):
        if (obj, method) == ("system", "info"):
            return {"uptime": 123, "load": [65536, 0, 0], "memory": {"total": 100, "available": 10},
                    "root": {"total": 82000, "free": 81628, "avail": 77528}}
        if (obj, method) == ("network.interface.wan", "status"):
            return {"up": True, "device": "wan"}
        if (obj, method) == ("network.device", "status"):
            return {"statistics": {"rx_errors": 3, "tx_errors": 2}}
        if (obj, method) == ("service", "list"):
            return {"nlbwmon": {"instances": {"instance1": {
                "running": True, "command": ["/usr/sbin/nlbwmon", "-o", "/etc/nlbwmon-data", "-b", "524288"],
            }}}}
        if (obj, method) == ("file", "list"):
            assert params == {"path": "/etc/nlbwmon-data"}
            return {"entries": [{"name": "20261201.db.gz", "type": "file", "size": 8291}]}
        if (obj, method) == ("file", "exec"):
            assert params == {"command": "/sbin/logread", "params": ["-l", "50"]}
            return {"code": 0, "stdout": "daemon.err nlbwmon: netlink buffer error\nprivate log"}
        if (obj, method) == ("file", "read"):
            return {"data": {"/proc/stat": "cpu  10 0 2 88 0 0 0 0",
                             "/proc/sys/net/netfilter/nf_conntrack_count": "80\n",
                             "/proc/sys/net/netfilter/nf_conntrack_max": "100\n",
                             "/proc/net/stat/nf_conntrack": "entries insert_failed drop early_drop\n0 1 4 2\n0 2 d 0",
                             "/proc/mounts": "overlay / overlay rw 0 0\ntmpfs /tmp tmpfs rw 0 0",
                             "/proc/net/snmp": "Tcp: OutSegs RetransSegs EstabResets\nTcp: 100 5 2",
                             "/proc/net/netlink": "sk Eth Pid Groups Rmem Wmem Dump Locks Drops Inode\n"
                             "0 12 3 0 0 0 0 0 4 120\n0 0 4 0 0 0 0 0 8 121"}[params["path"]]}
        return {}

    def nlbw_query(self, *args):
        return {"periods": ["2026-12-01"]}


class HealthTests(unittest.TestCase):
    def test_sample(self):
        wifi = {"updated": datetime.now(timezone.utc).isoformat(),
                "devices": [{"radio": {"signal": -81}}, {"radio": {}}]}
        value = router_health.sample(Router(), wifi)
        self.assertTrue(value["reachable"])
        self.assertEqual(value["load"], [1, 0, 0])
        self.assertEqual(value["memory_pct"], 90)
        self.assertEqual(value["storage_available_bytes"], 77528 * 1024)
        self.assertEqual(value["storage_used_bytes"], 372 * 1024)
        self.assertEqual(value["storage_total_bytes"], 82000 * 1024)
        self.assertEqual(value["conntrack_pct"], 80)
        self.assertEqual(value["cpu_ticks"], [100, 88])
        self.assertEqual(value["wifi_clients"], 2)
        self.assertEqual(value["wifi_signal_count"], 1)
        self.assertEqual(value["wifi_weak"], 1)
        self.assertTrue(value["nlbwmon_running"])
        self.assertFalse(value["storage_temporary"])
        self.assertEqual(value["database_filesystem"], "overlay")
        self.assertTrue(value["wan_up"])
        self.assertEqual(value["wan_counters"], {"rx_errors": 3, "tx_errors": 2})
        self.assertEqual(value["database_bytes"], 8291)
        self.assertEqual(value["netlink_buffer"], 524288)
        self.assertEqual(value["periods"], ["2026-12-01"])
        self.assertEqual(value["log_matches"], 1)
        self.assertEqual(value["log_events"], {"nlbwmon": 1})
        self.assertEqual(value["log_details"], [{"category": "nlbwmon", "message": "daemon.err nlbwmon: netlink buffer error"}])
        self.assertEqual(value["wifi_groups"][0]["weak"], 1)
        self.assertEqual(value["conntrack_stats"], {"insert_failed": 3, "drop": 17, "early_drop": 2})
        self.assertEqual(value["netlink_sockets"], {"120": 4})
        self.assertEqual(value["router_tcp"], {"OutSegs": 100, "RetransSegs": 5, "EstabResets": 2})
        self.assertNotIn("private log", str(value))

    def test_log_window_deduplicates_and_marks_lost_overlap(self):
        old = ["kern.err previous fault", "daemon.info unrelated message"]
        cursor, _, _ = router_health.log_window(old, [])
        _, events, gap = router_health.log_window(old + ["kernel: Out of memory"], cursor)
        self.assertEqual(events, {"memory": 1})
        self.assertFalse(gap)
        _, _, gap = router_health.log_window(["unrelated"] * 50, cursor)
        self.assertTrue(gap)

    def test_failed_optional_probe_preserves_other_fields(self):
        router = Router()
        call = router.call

        def limited(url, session, obj, method, params):
            if obj == "file":
                raise AccessDenied("Beperkte rechten")
            return call(url, session, obj, method, params)

        router.call = limited
        value = router_health.sample(router)
        self.assertTrue(value["reachable"])
        self.assertEqual(value["memory_pct"], 90)
        self.assertIsNone(value["conntrack_pct"])
        self.assertIn("conntrack_count", value["errors"])
        self.assertIn("file.read", value["errors"]["conntrack_count"])

    def test_expired_session_is_renewed(self):
        router = Router()
        call = router.call

        def expired(url, session, obj, method, params):
            if session == "test":
                raise AccessDenied("Sessie verlopen")
            return call(url, session, obj, method, params)

        router.call = expired
        self.assertTrue(router_health.sample(router)["reachable"])
        self.assertEqual(router.session, "renewed")

    def test_cpu_uses_deltas_and_ignores_restart(self):
        before = {"cpu_ticks": [100, 88], "uptime": 123}
        after = {"cpu_ticks": [200, 128], "uptime": 183}
        self.assertEqual(router_health.cpu_usage(after, before), 60)
        self.assertIsNone(router_health.cpu_usage({**after, "uptime": 10}, before))

    def test_history(self):
        with closing(sqlite3.connect(":memory:")) as db:
            router_health.initialize(db)
            now = int(time.time())
            router_health.store(db, {"timestamp": now - 91 * 86400})
            router_health.store(db, {"timestamp": now - 48 * 3600, "reachable": True})
            router_health.store(db, {"timestamp": now, "reachable": False})
            self.assertEqual(len(router_health.history(db)), 1)
            self.assertEqual(len(router_health.history(db, 168)), 2)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM router_health").fetchone()[0], 2)

    def test_unreachable(self):
        router = Router()

        def fail(*args):
            raise OSError("offline")

        router.call = fail
        value = router_health.sample(router)
        self.assertFalse(value["reachable"])
        self.assertIn("connection", value["errors"])

    def test_api_respects_ingress_and_period(self):
        import json
        from unittest.mock import Mock, patch

        import monitor

        request = Mock(path="/api/router-health?hours=6", client_address=("127.0.0.1", 1))
        monitor.Dashboard.do_GET(request)
        request.send_error.assert_called_once_with(403)
        request.client_address = ("172.30.32.2", 1)
        request.path = "/api/router-health?hours=2160"
        monitor.Dashboard.do_GET(request)
        request.send_json_error.assert_called_once()
        self.assertEqual(request.send_json_error.call_args.args[0], 400)

        request.path = "/api/router-health?hours=6"
        with patch.object(monitor, "OPENWRT_ENABLED", False):
            monitor.Dashboard.do_GET(request)
        payload = json.loads(request.reply.call_args.args[0])
        self.assertEqual(payload, {"configured": False, "samples": []})


class WifiHealthTests(unittest.TestCase):
    def test_api_reads_wifi_history_and_rejects_an_unsupported_period(self):
        import json
        from unittest.mock import Mock, patch

        import monitor

        request = Mock(path="/api/wifi-health?hours=720", client_address=("127.0.0.1", 1))
        monitor.Dashboard.do_GET(request)
        request.send_error.assert_called_once_with(403)
        request.client_address = ("172.30.32.2", 1)
        request.path = "/api/wifi-health?hours=6"
        monitor.Dashboard.do_GET(request)
        self.assertEqual(request.send_json_error.call_args.args[0], 400)

        request.path = "/api/wifi-health?hours=720"
        db = sqlite3.connect(":memory:")
        router_health.initialize(db)
        now = int(time.time())
        router_health.store(db, {"timestamp": now - 20 * 86400, "wifi_seen": {"01:23:45:67:89:ab": "Telefoon"},
                                 "wifi_log": {"clock": None, "events": []}})
        with patch.object(monitor, "database", return_value=db):
            monitor.Dashboard.do_GET(request)
        payload = json.loads(request.reply.call_args.args[0])
        self.assertEqual(payload["display_zone"], monitor.ZONE.key)
        self.assertEqual(payload["devices"][0]["name"], "Telefoon")
        self.assertEqual(len(payload["hours"]), 721)

    def test_timezone_names_bands_and_grouping_across_log_reads(self):
        from zoneinfo import ZoneInfo
        from wifi_health import report

        now = int(datetime(2026, 12, 5, 12, 15, tzinfo=timezone.utc).timestamp())
        mac = "01:23:45:67:89:ab"
        router = Router()
        call = router.call
        logs = [
            f"Sat Dec  5 12:14:00 2026 daemon.info hostapd: phy1-ap0: AP-STA-DISCONNECTED {mac}",
            f"Sat Dec  5 12:14:02 2026 daemon.info hostapd: phy1-ap0: STA {mac} IEEE 802.11: deauthenticated due to inactivity",
            f"Sat Dec  5 12:14:05 2026 daemon.info hostapd: phy1-ap0: AP-STA-CONNECTED {mac}",
            f"Sat Dec  5 12:14:10 2026 daemon.info hostapd: phy1-ap0: STA {mac} IEEE 802.11: group key handshake failed",
            f"Sat Dec  5 12:14:12 2026 daemon.info hostapd: phy1-ap0: AP-STA-DISCONNECTED {mac}",
        ]
        lines = logs[:1]

        def rpc(url, session, obj, method, params):
            if (obj, method) == ("file", "exec"):
                return {"code": 0, "stdout": "\n".join(lines)}
            payload = call(url, session, obj, method, params)
            if (obj, method) == ("system", "info"):
                payload.update(localtime=now, unixtime=now)
            return payload

        from unittest.mock import patch
        router.call = rpc
        options = {"diagnostics": False, "timezone": ZoneInfo("Europe/Amsterdam"),
                   "hosts": {"192.168.1.3": {"mac": mac, "name": "Telefoon"}}}
        wifi = {"bands": {"phy1-ap0": "5g"}}
        with patch("router_health.time.time", return_value=now - 60):
            first = router_health.sample(router, wifi, **options)
        lines.extend(logs[1:])
        with patch("router_health.time.time", return_value=now):
            second = router_health.sample(router, wifi, **options, log_cursor=first["log_cursor"])
        self.assertEqual(len(second["wifi_log"]["events"]), 4)
        self.assertEqual(second["log_details"][0]["device_name"], "Telefoon")
        second.update(cpu_pct=60, memory_pct=40, connectivity={"router_loss_pct": 25, "router_jitter_ms": 3})
        summary = report([first, second], now - 60, now)
        self.assertTrue(summary["timezone"]["zone_differs"])
        self.assertEqual(summary["top"], [{"mac": mac, "name": "Telefoon", "problem": 1, "unknown": 0, "inactive": 1}])
        self.assertEqual([event["messages"] for event in summary["events"]], [2, 2])
        self.assertEqual(summary["hours"][0]["5g"], 1)
        self.assertEqual(summary["hours"][0]["2g"], 0)
        self.assertEqual(summary["metrics"]["loss_pct"]["during"], 25)
        self.assertEqual(summary["events"][0]["timestamp"], now - 50)

    def test_gaps_and_unknown_timestamps_do_not_create_hourly_zeros(self):
        from wifi_health import report

        start = 3600
        event = {"timestamp": None, "mac": "01:23:45:67:89:ab", "name": None,
                 "interface": "phy0-ap0", "kind": "unknown", "band": "2g"}
        samples = [{"timestamp": start, "log_events": {}},
                   {"timestamp": start + 3600, "wifi_log": {"clock": None, "events": [event], "gap": True}}]
        summary = report(samples, start, start + 3600)
        self.assertEqual(summary["coverage"], {"incomplete_hours": 2, "unavailable_samples": 1,
                                             "clock_warnings": 1, "undated_messages": 1})
        self.assertTrue(all(hour["2g"] is None for hour in summary["hours"]))
        self.assertTrue(summary["events"][0]["undated"])
        self.assertEqual(summary["top"][0]["unknown"], 1)


    def test_partial_hour_and_router_metrics_without_a_working_log(self):
        from wifi_health import report

        start = 3600
        samples = [{"timestamp": start, "cpu_pct": 24, "connectivity": {"router_loss_pct": 25},
                    "wifi_log": {"clock": None, "events": [], "gap": True}},
                   {"timestamp": start + 60, "cpu_pct": 32, "connectivity": {"router_loss_pct": 0},
                    "errors": {"log": "file.exec (log): toegang geweigerd"}}]
        summary = report(samples, start, start + 120)
        self.assertEqual(summary["successful_reads"], 1)
        self.assertEqual(summary["log_error"], "file.exec (log): toegang geweigerd")
        self.assertFalse(summary["hours"][0]["complete"])
        self.assertEqual(summary["hours"][0]["2g"], 0)
        self.assertEqual(summary["metrics"]["cpu_pct"]["other"], 28)
        self.assertEqual(summary["metrics"]["loss_pct"]["other_count"], 2)


class WifiCompressedHistoryTests(unittest.TestCase):
    def test_mixed_history(self):
        import wifi_health
        from health_codec import encode
        import json
        now = int(time.time())
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.execute("CREATE TABLE router_health (timestamp INTEGER, payload)")
        for ts, pack in ((now-60, json.dumps), (now-30, encode)):
            row = {"timestamp": ts, "wifi_seen": {}, "wifi_log": None, "padding": "x"*1000}
            value = pack(row)
            if pack is encode:
                self.assertIsInstance(value, bytes)
            db.execute("INSERT INTO router_health VALUES (?,?)", (ts,value))
        self.assertEqual(wifi_health.history(db,1)["coverage"]["unavailable_samples"],2)
