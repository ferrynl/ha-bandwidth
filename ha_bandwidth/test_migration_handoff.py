import sqlite3
import tempfile
import unittest
from pathlib import Path
from contextlib import closing
from migration_handoff import publish, remove

class HandoffTest(unittest.TestCase):
    def test_snapshot_and_remove_preserve_source(self):
        with tempfile.TemporaryDirectory() as work, closing(sqlite3.connect(Path(work)/"original.db")) as db:
            db.execute("PRAGMA journal_mode=WAL")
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
