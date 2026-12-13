"""Read-only, bounded storage inventory; never export measurement rows or secrets."""
import os
import re
import stat
from pathlib import Path
from datetime import datetime, timezone

def storage_diagnostics(root, retention_days, local_enabled):
    root = Path(root)
    def size(path):
        try:
            s = path.lstat()
            return s.st_size if stat.S_ISREG(s.st_mode) else None
        except OSError:
            return None
    files = {key:size(root / name) for key,name in (
        ("database","bandwidth.sqlite3"),("wal","bandwidth.sqlite3-wal"),
        ("shm","bandwidth.sqlite3-shm"),("recovery","pre-restore.sqlite3"))}
    snapshots = []
    partial = False
    folder = root / "scheduled-backups"
    try:
        if folder.is_symlink():
            raise OSError("Unexpected backup directory")
        with os.scandir(folder) as entries:
            for index, entry in enumerate(entries):
                if index >= 512:
                    partial = True
                    break
                if re.fullmatch(r"\d{4}-\d{2}-\d{2}-(daily|weekly)\.sqlite3",entry.name):
                    n = size(Path(entry.path))
                    if n is not None:
                        snapshots.append({"date":entry.name[:10],"kind":entry.name[11:-8],"bytes":n})
    except FileNotFoundError:
        pass
    except OSError:
        partial = True
    return {"measured_at":datetime.now(timezone.utc).isoformat(),"status":"partial" if partial else "ok",
            "files_bytes":files,"scheduled_backup_count":len(snapshots), "scheduled_backup_limit":10,
            "scheduled_backup_bytes":sum(x["bytes"] for x in snapshots),
            "scheduled_backups":sorted(snapshots,key=lambda x:x["date"],reverse=True),
            "retention_days":retention_days,"backup_mode":"local" if local_enabled else "home_assistant",
            "central_backup_verified":False}
