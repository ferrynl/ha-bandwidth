import tempfile
import unittest
from pathlib import Path
from storage_diagnostics import storage_diagnostics

class StorageDiagnosticsTests(unittest.TestCase):
    def test_inventory_preserves_snapshots(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            (root/"bandwidth.sqlite3").write_bytes(b"x"*100)
            folder=root/"scheduled-backups"
            folder.mkdir()
            backup=folder/"2026-12-01-weekly.sqlite3"
            backup.write_bytes(b"x"*200)
            (folder/"2026-12-02-daily.sqlite3").symlink_to(backup)
            (root/"options.json").write_text("SECRET")
            result=storage_diagnostics(root,365,False)
            self.assertEqual(result["scheduled_backup_count"],1)
            self.assertEqual(result["scheduled_backup_bytes"],200)
            self.assertEqual(result["files_bytes"]["database"],100)
            self.assertEqual(result["backup_mode"],"home_assistant")
            self.assertFalse(result["central_backup_verified"])
            self.assertNotIn("SECRET",str(result))
            self.assertTrue(backup.exists())
