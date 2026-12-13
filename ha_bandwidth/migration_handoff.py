"""Explicit local migration snapshot. Never exports options or credentials.

The HA shared folder is accessible to other authorized add-ons. The admin
must opt in to publication and can remove the handoff after importing.
"""
import os
import json
import shutil
import stat
import tempfile
from pathlib import Path
from storage_backup import snapshot, TABLES
import sqlite3
from contextlib import closing

ROOT = Path("/share/control-center-migration")

BOOL_KEYS = ("local_scheduled_backups", "create_ha_dashboard", "publish_to_ha", "publish_ip_entities", "track_peers", "track_app_destinations", "track_self_traffic", "zyxel_direct")

def preferences(options, budget):
    result = {key: options[key] for key in BOOL_KEYS if type(options.get(key)) is bool}
    for key, value in (("data_budget_source", budget.get("source")), ("data_budget_reset_day", budget.get("reset_day")), ("data_budget_warn_percent", budget.get("warn_percent"))):
        if key == "data_budget_source" and value in ("modem", "openwrt", "host"):
            result[key] = value
        elif key != "data_budget_source" and type(value) is int and 1 <= value <= (28 if key.endswith("reset_day") else 99):
            result[key] = value
    return result

def compact_snapshot(connection, staged):
    # Take a consistent SQLite snapshot before removing anything. Never modify the live database.
    snapshot(connection, staged)
    with closing(sqlite3.connect(staged)) as copy:
        copy.execute("PRAGMA trusted_schema=OFF")
        tables = copy.execute("SELECT name,type FROM pragma_table_list WHERE schema='main' AND name NOT LIKE 'sqlite_%'").fetchall()
        # Do not silently drop unknown history: report it and keep it in the source snapshot.
        reports = {}
        for table, columns in TABLES.items():
            if (table, "table") not in tables:
                if table == "traffic":
                    raise ValueError("Missing traffic table")
                continue
            # Identifiers come exclusively from the fixed storage_backup.TABLES mapping.
            count = copy.execute("SELECT count(*) FROM " + table).fetchone()[0]
            reports[table] = {"rows": count}
        # Compact all pages, preserving even tables not yet understood by the importer.
        copy.execute("VACUUM")
        if copy.execute("PRAGMA quick_check(1)").fetchone() != ("ok",):
            raise ValueError("Snapshot integrity check failed")
        for table, report in reports.items():
            if copy.execute("SELECT count(*) FROM " + table).fetchone()[0] != report["rows"]:
                raise ValueError("Snapshot row count changed")
        try:
            sizes = dict(copy.execute("SELECT name,sum(pgsize) FROM dbstat GROUP BY name"))
            for table, report in reports.items():
                report["bytes"] = sizes.get(table, 0)
        except sqlite3.OperationalError:
            pass
        return reports


def publish(connection, root=ROOT, settings=None):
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
        reports = compact_snapshot(connection, staged)
        # Control Center runs as an unprivileged user. The shared mount is an
        # explicit admin-approved transfer, not private storage.
        staged.chmod(0o644)
        size = staged.stat().st_size
        if settings is not None:
            config = Path(work) / "settings.json"
            config.write_text(json.dumps(settings, sort_keys=True), encoding="utf-8")
            config.chmod(0o644)
            os.replace(config, root / "bandwidth-settings.json")
        os.replace(staged, root / "bandwidth.sqlite3")
    return {"ok": True, "bytes": size, "tables": reports, "source_bytes": pages * page_size}

def remove(root=ROOT):
    root = Path(root)
    if not stat.S_ISDIR(root.lstat().st_mode):
        raise ValueError("Invalid handoff directory")
    (root / "bandwidth.sqlite3").unlink(missing_ok=True)
    (root / "bandwidth-settings.json").unlink(missing_ok=True)
