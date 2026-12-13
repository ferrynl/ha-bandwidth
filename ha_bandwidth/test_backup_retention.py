import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import monitor

class BackupRetentionTest(unittest.TestCase):
    def test_retains_ten_newest_and_leaves_other_files(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for day in range(1,26):
                (root / f"2026-11-{day:02d}-daily.sqlite3").write_bytes(b"fixture")
            recovery = root / "pre-restore.sqlite3"
            recovery.write_bytes(b"recovery")
            marker = root / "last-date"
            marker.write_text("2026-11-25")
            external = root / "outside.sqlite3"
            external.write_bytes(b"keep")
            (root / "2026-12-01-daily.sqlite3").symlink_to(external)
            with patch.object(monitor,"BACKUP_DIR",root), monitor.BACKUP_LOCK:
                self.assertEqual(monitor.prune_local_backups(),15)
                self.assertEqual(len(monitor.saved_backups()),10)
                self.assertEqual(monitor.saved_backups()[-1].name,"2026-11-16-daily.sqlite3")
                self.assertEqual(monitor.prune_local_backups(),0)
            self.assertEqual(recovery.read_bytes(),b"recovery")
            self.assertEqual(external.read_bytes(),b"keep")
            self.assertTrue(marker.exists())
    def test_missing_folder_not_created(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder) / "missing"
            with patch.object(monitor,"BACKUP_DIR",root), monitor.BACKUP_LOCK:
                self.assertEqual(monitor.prune_local_backups(),0)
            self.assertFalse(root.exists())
