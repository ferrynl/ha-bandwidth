import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from collections import namedtuple
from contextlib import closing
from monitor import compact_database

class CompactionTests(unittest.TestCase):
    def test_compaction_reclaims_space_and_preserves_rows(self):
        with tempfile.TemporaryDirectory() as folder, closing(sqlite3.connect(Path(folder)/"test.db")) as db:
            db.execute("CREATE TABLE sample (id INTEGER PRIMARY KEY, payload BLOB)")
            db.executemany("INSERT INTO sample VALUES (?,zeroblob(16384))", [(i,) for i in range(800)])
            db.execute("DELETE FROM sample WHERE id < 750")
            db.commit()
            expected = db.execute("SELECT id,length(payload) FROM sample ORDER BY id").fetchall()
            before = db.execute("PRAGMA page_count").fetchone()[0]
            usage = namedtuple("Usage","total used free")
            with patch("monitor.shutil.disk_usage",return_value=usage(1,1,0)):
                self.assertFalse(compact_database(db,folder))
            self.assertEqual(db.execute("PRAGMA page_count").fetchone()[0],before)
            with patch("monitor.shutil.disk_usage",return_value=usage(10**10,0,10**10)):
                self.assertTrue(compact_database(db,folder))
            self.assertLess(db.execute("PRAGMA page_count").fetchone()[0],before)
            self.assertEqual(db.execute("SELECT id,length(payload) FROM sample ORDER BY id").fetchall(),expected)
            self.assertEqual(db.execute("PRAGMA integrity_check").fetchone()[0],"ok")
