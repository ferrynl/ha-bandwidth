"""Explicit local migration snapshot. Never exports options or credentials.

The HA shared folder is accessible to other authorized add-ons. The admin
must opt in to publication and can remove the handoff after importing.
"""
import os
import shutil
import stat
import tempfile
from pathlib import Path
from storage_backup import snapshot

ROOT = Path("/share/control-center-migration")

def publish(connection, root=ROOT):
    root = Path(root)
    root.mkdir(mode=0o755, exist_ok=True)
    if not stat.S_ISDIR(root.lstat().st_mode):
        raise ValueError("Invalid handoff directory")
    pages = connection.execute("PRAGMA page_count").fetchone()[0]
    page_size = connection.execute("PRAGMA page_size").fetchone()[0]
    if shutil.disk_usage(root).free < pages * page_size * 2 + 64 * 1024 * 1024:
        raise ValueError("Insufficient space for snapshot")
    with tempfile.TemporaryDirectory(prefix=".bandwidth-", dir=root) as work:
        staged = Path(work) / "snapshot.sqlite3"
        snapshot(connection, staged)
        # Control Center runs as an unprivileged user. The shared mount is an
        # explicit admin-approved transfer, not private storage.
        staged.chmod(0o644)
        size = staged.stat().st_size
        os.replace(staged, root / "bandwidth.sqlite3")
    return {"ok": True, "bytes": size}

def remove(root=ROOT):
    root = Path(root)
    if not stat.S_ISDIR(root.lstat().st_mode):
        raise ValueError("Invalid handoff directory")
    (root / "bandwidth.sqlite3").unlink(missing_ok=True)
