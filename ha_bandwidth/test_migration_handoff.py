import sqlite3
import tempfile
import unittest
from pathlib import Path
from contextlib import closing
from migration_handoff import publish, remove, preferences

class HandoffTest(unittest.TestCase):
    def test_snapshot_and_remove_preserve_source(self):
        with tempfile.TemporaryDirectory() as work, closing(sqlite3.connect(Path(work)/"original.db")) as db:
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("CREATE TABLE traffic (hour,kind,source,label,rx,tx)")
            db.execute("CREATE TABLE sample (n INTEGER)")
            db.execute("INSERT INTO sample VALUES (42)")
            db.commit()
            root=Path(work)/"shared"
            self.assertTrue(publish(db,root)["ok"])
            with closing(sqlite3.connect(root/"bandwidth.sqlite3")) as copied:
                self.assertEqual(copied.execute("SELECT n FROM sample").fetchone(),(42,))
            remove(root)
            self.assertFalse((root/"bandwidth.sqlite3").exists())
            self.assertEqual(db.execute("SELECT n FROM sample").fetchone(),(42,))

    def test_preferences_exclude_credentials(self):
        values=preferences({"track_peers":True,"openwrt_password":"secret","ipinfo_token":"secret"}, {"source":"host","reset_day":3,"warn_percent":80})
        self.assertEqual(values,{"track_peers":True,"data_budget_source":"host","data_budget_reset_day":3,"data_budget_warn_percent":80})
