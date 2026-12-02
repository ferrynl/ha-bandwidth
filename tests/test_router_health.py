import sys
import sqlite3
import time
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ha_bandwidth"))
import router_health

class Router:
    settings = {"openwrt_url": "http://192.168.1.1"}
    session = "test"
    def call(self, url, session, obj, method, params):
        if method == "info":
            return {"uptime": 123, "load": [65536, 0, 0], "memory": {"total": 100, "available": 50}}
        return {}
    def nlbw_query(self, *args):
        return {"periods": ["2026-12-01"]}
    def connection_links(self):
        return {"aa:bb:cc:dd:ee:ff": {"connection": "Wifi 2,4 GHz", "wireless": {"signal": -60}}}, ""

class HealthTests(unittest.TestCase):
    def test_sample(self):
        value = router_health.sample(Router())
        self.assertTrue(value["reachable"])
        self.assertEqual(value["load"], [1, 0, 0])
        self.assertEqual(len(value["wifi"]), 1)
    def test_history(self):
        with sqlite3.connect(":memory:") as db:
            router_health.initialize(db)
            now = int(time.time())
            router_health.store(db, {"timestamp": now - 91 * 86400})
            router_health.store(db, {"timestamp": now, "reachable": False})
            self.assertEqual(len(router_health.history(db)), 1)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM router_health").fetchone()[0], 1)
    def test_unreachable(self):
        router = Router()
        def fail(*args):
            raise ValueError("offline")
        router.call = fail
        value = router_health.sample(router)
        self.assertFalse(value["reachable"])
        self.assertIn("system", value["errors"])
