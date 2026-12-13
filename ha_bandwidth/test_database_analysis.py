import sqlite3
import tempfile
import unittest
from contextlib import closing
from datetime import date
from pathlib import Path
from database_analysis import analyze
from rollup import summarize

class DatabaseAnalysisTest(unittest.TestCase):
    def test_analysis_is_read_only_and_rollup_preserves_daily_totals(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "bandwidth.sqlite3"
            with closing(sqlite3.connect(path)) as db, db:
                db.execute("CREATE TABLE traffic (hour TEXT,kind TEXT,source TEXT,label TEXT,rx INTEGER,tx INTEGER,PRIMARY KEY(hour,kind,source)) WITHOUT ROWID")
                db.executemany("INSERT INTO traffic VALUES (?,?,?,?,?,?)", [
                    ("2026-10-01T01","app","secret-source","secret-label",100,20),
                    ("2026-10-01T02","app","secret-source","secret-label",200,40),
                    ("2026-12-12T01","app","secret-source","secret-label",50,10)])
            original=path.read_bytes()
            report=analyze(folder,date(2026,12,13))
            self.assertEqual(report["tables"][0]["rows"],3)
            self.assertEqual(report["rollup_preview"][0]["rows_saved"],1)
            self.assertEqual(report["rollup_preview"][1]["rows_saved"],1)
            self.assertNotIn("secret-source",str(report))
            self.assertNotIn("secret-label",str(report))
            self.assertEqual(path.read_bytes(),original)
            with closing(sqlite3.connect(path)) as db, db:
                query="SELECT substr(hour,1,10),kind,source,SUM(rx),SUM(tx) FROM traffic GROUP BY 1,2,3"
                before=db.execute(query).fetchall()
                summarize(db,"2026-12-06")
                self.assertEqual(before,db.execute(query).fetchall())
    def test_compression_preview_does_not_change_payload(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "bandwidth.sqlite3"
            payload = '{"secret":"' + 'repeat' * 200 + '"}'
            with closing(sqlite3.connect(path)) as db, db:
                db.execute("CREATE TABLE router_health (timestamp INTEGER PRIMARY KEY,payload TEXT NOT NULL)")
                db.execute("INSERT INTO router_health VALUES (?,?)",(1797148800,payload))
            original=path.read_bytes()
            report=analyze(folder,date(2026,12,13))
            sample=report["optimization_preview"]["router_health"]
            self.assertEqual(sample["sample_rows"],1)
            self.assertLess(sample["compressed_payload_bytes"],sample["raw_payload_bytes"])
            self.assertNotIn("secret",str(report))
            self.assertEqual(path.read_bytes(),original)

    def test_missing_database_does_not_create_file(self):
        with tempfile.TemporaryDirectory() as folder:
            self.assertEqual(analyze(folder)["status"],"partial")
            self.assertFalse((Path(folder)/"bandwidth.sqlite3").exists())
