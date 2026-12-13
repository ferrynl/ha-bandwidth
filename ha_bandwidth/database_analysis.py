"""Read-only, time-bounded SQLite storage analysis. No measurement values or identifiers exported."""
import sqlite3
import time
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
import stat
import zlib
from health_codec import decode_text

TABLES = {
    "traffic": "hour", "app_destinations": "day", "ipinfo_cache": None,
    "traffic_alerts": "timestamp", "router_health": "timestamp", "modem_health": "timestamp",
}

def analyze(root, today=None, timeout=15):
    root = Path(root)
    path = root / "bandwidth.sqlite3"
    result = {"status": "partial", "measured_at": datetime.now(timezone.utc).isoformat(),
              "files_bytes": {}, "tables": [], "objects": [], "rollup_preview": [], "optimization_preview": {}}
    for suffix in ("", "-wal", "-shm"):
        try:
            info = Path(str(path) + suffix).lstat()
            result["files_bytes"][suffix or "database"] = info.st_size if stat.S_ISREG(info.st_mode) else None
        except OSError:
            result["files_bytes"][suffix or "database"] = None
    if result["files_bytes"]["database"] is None:
        return result
    deadline = time.monotonic() + timeout
    today = today or datetime.now(timezone.utc).date()
    try:
        with closing(sqlite3.connect(path.absolute().as_uri() + "?mode=ro", uri=True, timeout=2)) as db:
            db.execute("PRAGMA query_only=ON")
            db.execute("PRAGMA trusted_schema=OFF")
            db.set_progress_handler(lambda: int(time.monotonic() >= deadline), 1000)
            db.execute("BEGIN")
            page_size = db.execute("PRAGMA page_size").fetchone()[0]
            pages = db.execute("PRAGMA page_count").fetchone()[0]
            free = db.execute("PRAGMA freelist_count").fetchone()[0]
            result.update(page_size=page_size, page_count=pages, allocated_bytes=page_size*pages,
                          freelist_bytes=page_size*free)
            schema = dict(db.execute("SELECT name,tbl_name FROM sqlite_schema WHERE type IN ('table','index')"))
            # Never include arbitrary schema names: only known tables and their known indexes.
            try:
                objects = db.execute("SELECT name,SUM(pgsize),SUM(payload),SUM(unused) FROM dbstat GROUP BY name").fetchall()
                result["dbstat_available"] = True
                other_bytes = 0
                for name, allocated, payload, unused in objects:
                    table = schema.get(name)
                    if table not in TABLES:
                        other_bytes += allocated
                        continue
                    result["objects"].append({"name": name if name == table or name in (
                        "app_destinations_day","traffic_kind_hour","traffic_kind_source_hour") else "other_index",
                        "table": table, "allocated_bytes": allocated, "payload_bytes": payload, "unused_bytes": unused})
                result["other_object_bytes"] = other_bytes
                result["unattributed_bytes"] = page_size*(pages-free)-sum(r[1] for r in objects)
            except sqlite3.Error:
                result["dbstat_available"] = False
            for table, field in TABLES.items():
                if schema.get(table) != table:
                    continue
                # SQL identifiers are fixed constants, not input.
                query = {
                    "traffic":"SELECT COUNT(*),MIN(hour),MAX(hour) FROM traffic",
                    "app_destinations":"SELECT COUNT(*),MIN(day),MAX(day) FROM app_destinations",
                    "ipinfo_cache":"SELECT COUNT(*),NULL,NULL FROM ipinfo_cache",
                    "traffic_alerts":"SELECT COUNT(*),MIN(timestamp),MAX(timestamp) FROM traffic_alerts",
                    "router_health":"SELECT COUNT(*),MIN(timestamp),MAX(timestamp) FROM router_health",
                    "modem_health":"SELECT COUNT(*),MIN(timestamp),MAX(timestamp) FROM modem_health",
                }[table]
                count, first, last = db.execute(query).fetchone()
                # Dates only, never raw strings from the database.
                def date_only(value):
                    try:
                        if type(value) is int:
                            return datetime.fromtimestamp(value, timezone.utc).date().isoformat()
                        return datetime.strptime(value[:10], "%Y-%m-%d").date().isoformat()
                    except (TypeError, ValueError, OverflowError, OSError):
                        return None
                owned = [r for r in result["objects"] if r["table"] == table]
                result["tables"].append({"table":table,"rows":count,"first_day":date_only(first),"last_day":date_only(last),
                    "allocated_bytes":sum(r["allocated_bytes"] for r in owned) if result["dbstat_available"] else None})
            if schema.get("traffic") == "traffic":
                for days in (7,30):
                    cutoff = (today-timedelta(days=days)).isoformat()
                    before, after = db.execute(
                        "SELECT COALESCE(SUM(n),0),COUNT(*) FROM (SELECT COUNT(*) AS n FROM traffic WHERE hour < ? GROUP BY substr(hour,1,10),kind,source)",
                        (cutoff,)).fetchone()
                    result["rollup_preview"].append({"retain_hourly_days":days,"eligible_rows":before,
                        "daily_rows_after":after,"rows_saved":before-after,
                        "row_reduction_percent":round(100*(before-after)/before,2) if before else 0,
                        "preserves":"download/upload totals per day, kind and source; not hourly peaks",
                        "bytes_saved":None})
            if schema.get("app_destinations") == "app_destinations":
                # The large secondary index duplicates the WITHOUT ROWID primary key.
                # Measure the candidate query plans without modifying any schema.
                plans = {}
                for name, sql, args in (
                    ("app_period", "SELECT ip, SUM(rx), SUM(tx) FROM app_destinations WHERE app = ? AND day >= ? AND day < ? GROUP BY ip", ("__preview__", "2000-01-01", "2000-02-01")),
                    ("host_period", "SELECT ip, SUM(rx), SUM(tx) FROM app_destinations WHERE app GLOB ? AND day >= ? AND day < ? GROUP BY ip", ("@host:*", "2000-01-01", "2000-02-01")),
                    ("retention", "DELETE FROM app_destinations WHERE day < ?", ("2000-01-01",)),
                ):
                    plans[name] = [row[3] for row in db.execute("EXPLAIN QUERY PLAN " + sql, args)]
                index = next((r for r in result["objects"] if r["name"] == "app_destinations_day"), None)
                result["optimization_preview"]["destination_index"] = {
                    "allocated_bytes": index["allocated_bytes"] if index else None,
                    "query_plans": plans,
                    "note": "Potential reclaim only; index removal requires performance tests and compaction.",
                }
            # Lossless compression sample of recent health payloads: count bytes, never export payloads.
            for table, sql in (
                ("router_health", "SELECT payload FROM router_health ORDER BY timestamp DESC LIMIT 512"),
                ("modem_health", "SELECT payload FROM modem_health ORDER BY timestamp DESC LIMIT 512"),
            ):
                if schema.get(table) != table:
                    continue
                raw = packed = count = 0
                for (payload,) in db.execute(sql):
                    try:
                        data = decode_text(payload).encode("utf-8")
                    except ValueError:
                        continue
                    if len(data) > 98304 or time.monotonic() >= deadline:
                        break
                    encoded = zlib.compress(data, level=6)
                    raw += len(data)
                    packed += len(encoded)
                    count += 1
                result["optimization_preview"][table] = {
                    "sample_rows": count, "raw_payload_bytes": raw, "compressed_payload_bytes": packed,
                    "payload_reduction_percent": round(100*(raw-packed)/raw,2) if raw else None,
                    "note": "Lossless sample only; not a prediction of SQLite file size.",
                }
            result["status"] = "ok" if result.get("dbstat_available") else "partial"
    except (OSError, sqlite3.Error, ValueError):
        result["status"] = "partial"
    return result
