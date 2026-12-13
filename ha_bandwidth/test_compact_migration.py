import sqlite3
import tempfile
import unittest
from pathlib import Path
from migration_handoff import compact_snapshot

class CompactMigrationTests(unittest.TestCase):
    def test_compaction_preserves_known_and_unknown_rows(self):
        with tempfile.TemporaryDirectory() as work:
            source = Path(work) / "live.sqlite3"
            target = Path(work) / "snapshot.sqlite3"
            with sqlite3.connect(source) as db:
                db.execute("CREATE TABLE traffic (hour,kind,source,label,rx,tx)")
                db.execute("INSERT INTO traffic VALUES ('2026-12-01T00','app','a','A',1,2)")
                db.execute("CREATE TABLE unknown_history (payload)")
                db.execute("INSERT INTO unknown_history VALUES ('keep')")
                db.execute("CREATE TABLE scratch (payload)")
                db.executemany("INSERT INTO scratch VALUES (?)", [(b'x'*4096,)]*128)
                db.execute("DELETE FROM scratch")
                db.commit()
                before = source.stat().st_size
                report = compact_snapshot(db, target)
                self.assertEqual(source.stat().st_size, before)
                self.assertLess(target.stat().st_size, before)
                self.assertEqual(report["traffic"]["rows"], 1)
                with sqlite3.connect(target) as copy:
                    self.assertEqual(copy.execute("SELECT * FROM traffic").fetchall(), db.execute("SELECT * FROM traffic").fetchall())
                    self.assertEqual(copy.execute("SELECT * FROM unknown_history").fetchall(), [('keep',)])
