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
