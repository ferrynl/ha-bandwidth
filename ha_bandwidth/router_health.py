"""Read-only router diagnostics; missing measurements remain unknown."""
import json
import time
from contextlib import closing
from openwrt import ubus_url, OpenWrt

def sample(router):
    url = ubus_url(router.settings["openwrt_url"])
    result = {"timestamp": int(time.time()), "reachable": False, "errors": {}}
    def read(key, obj, method, params=None):
        try:
            return router.call(url, router.session, obj, method, params or {})
        except (OSError, ValueError) as exc:
            result["errors"][key] = str(exc)
            return {}
    try:
        if not router.session:
            router.login(url)
        info = read("system", "system", "info")
        result["reachable"] = bool(info)
        if not info:
            router.session = ""
            return result
        result["uptime"] = info.get("uptime")
        result["load"] = [v / 65536 for v in info.get("load", []) if isinstance(v, int)]
        result["memory"] = info.get("memory", {})
        result["board"] = read("board", "system", "board")
        result["nlbwmon"] = read("nlbwmon", "service", "list", {"name": "nlbwmon"}).get("nlbwmon")
        try:
            result["periods"] = router.nlbw_query("periods").get("periods")
        except (OSError, ValueError) as exc:
            result["errors"]["periods"] = str(exc)
        try:
            links, error = router.connection_links()
            result["wifi"] = links
            if error:
                result["errors"]["bridge"] = error
        except (OSError, ValueError) as exc:
            result["errors"]["wifi"] = str(exc)
        result["radios"] = read("radios", "network.wireless", "status")
    except (OSError, ValueError) as exc:
        result["errors"]["connection"] = str(exc)
        router.session = ""
    return result

def initialize(db):
    db.execute("CREATE TABLE IF NOT EXISTS router_health (timestamp INTEGER PRIMARY KEY, payload TEXT NOT NULL)")
    db.commit()

def store(db, value):
    with db:
        db.execute("INSERT OR REPLACE INTO router_health VALUES (?, ?)", (value["timestamp"], json.dumps(value)))
        db.execute("DELETE FROM router_health WHERE timestamp < ?", (value["timestamp"] - 90 * 86400,))

def history(db, hours=24):
    hours = max(1, min(2160, int(hours)))
    cutoff = int(time.time()) - hours * 3600
    rows = db.execute("SELECT payload FROM router_health WHERE timestamp >= ? ORDER BY timestamp", (cutoff,))
    return [json.loads(row[0]) for row in rows]

def monitor(database, settings):
    router = OpenWrt(settings)
    while True:
        started = time.monotonic()
        try:
            value = sample(router)
            with closing(database()) as db:
                store(db, value)
        except Exception:
            import logging
            logging.exception("OpenWrt health sampling failed")
        time.sleep(max(5, 60 - (time.monotonic() - started)))
