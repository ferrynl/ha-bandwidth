import sqlite3
import time
import unittest
from contextlib import closing

from modem import cellular_health, health_history, initialize_health, modem_wan_stats, store_health


class TestModemHealth(unittest.TestCase):
    def test_radio_fields_and_optional_wan_counters(self):
        radio = cellular_health({"INTF_Status": "Up", "INTF_RSRP": "-87",
                                 "INTF_RSRQ": 0, "USIM_IMSI": "private",
                                 "NSA_Enable": True, "NSA_RSRP": -103})
        self.assertEqual(radio, {"status": "Up", "rsrp": -87, "nsa": {"rsrp": -103}})
        traffic = {"ipIface": [{"Name": "WAN", "X_ZYXEL_SrvName": "Cellular WAN 1"}],
                   "ipIfaceSt": [{"ErrorsSent": 0, "PacketsReceived": 1000, "ErrorsReceived": False}]}
        self.assertEqual(modem_wan_stats(traffic), {"Cellular WAN 1": {"ErrorsSent": 0, "PacketsReceived": 1000}})

    def test_modem_health_keeps_recent_samples_only(self):
        with closing(sqlite3.connect(":memory:")) as db:
            initialize_health(db)
            now = int(time.time())
            store_health(db, {"timestamp": now - 91 * 86400})
            recent = {"timestamp": now, "wan": [{"name": "Cellular WAN 1", "rx": 100, "tx": 200}]}
            store_health(db, recent)
            self.assertEqual(health_history(db, 6), [recent])
            self.assertEqual(db.execute("SELECT COUNT(*) FROM modem_health").fetchone()[0], 1)
