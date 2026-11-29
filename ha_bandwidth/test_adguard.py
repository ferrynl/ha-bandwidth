import json
import threading
import unittest
from contextlib import closing
from datetime import date, datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest.mock import patch

import adguard
import monitor
from test_calibration_backup_cards import DatabaseCase

LOG = {"data": [
    {"question": {"name": "Video.Example.NET.", "type": "A"}, "answer": [
        {"type": "CNAME", "value": "edge.example.net.", "ttl": 60}, {"type": "A", "value": "93.184.216.34", "ttl": 60},
        {"type": "AAAA", "value": "2606:2800:220:1:248:1893:25c8:1946", "ttl": 60}]},
    {"question": {"name": "older.example.org", "type": "A"}, "answer": [{"type": "A", "value": "93.184.216.34"}]},
    {"question": {"host": "tracker.example.com"}, "answer": [{"type": "A", "value": "0.0.0.0"}]},
    {"question": {"name": "bad name!.example"}, "answer": [{"type": "A", "value": "198.51.100.7"}]},
    {"question": {"name": "nx.example"}, "answer": None},
    "rommel", {"question": "x", "answer": [{"type": "A", "value": "198.51.100.8"}]},
    {"question": {"name": "old-style.example"}, "answer": [{"type": "A", "value": "not-an-ip"}, {"type": "A", "value": "198.51.100.9"}]},
]}


class ParseTests(unittest.TestCase):
    def test_names_come_from_a_and_aaaa_answers_and_the_newest_entry_wins(self):
        names = adguard.parse_querylog(LOG)
        self.assertEqual(names["93.184.216.34"], "video.example.net")
        self.assertEqual(names["2606:2800:220:1:248:1893:25c8:1946"], "video.example.net")

    def test_blocked_answers_bad_names_and_garbage_are_skipped(self):
        names = adguard.parse_querylog(LOG)
        self.assertNotIn("0.0.0.0", names)
        self.assertNotIn("198.51.100.7", names)
        self.assertNotIn("198.51.100.8", names)
        self.assertEqual(names["198.51.100.9"], "old-style.example")
        for junk in (None, [], "x", {}, {"data": None}, {"data": "x"}):
            self.assertEqual(adguard.parse_querylog(junk), {})

    def test_url_is_checked(self):
        self.assertEqual(adguard.normalize_url(" http://192.168.1.2:3000/ "), "http://192.168.1.2:3000")
        self.assertEqual(adguard.normalize_url(""), "")
        for bad in ("192.168.1.2", "ftp://x", "http://user:pw@host", "http://host/control", "http://host?x=1", "http://"):
            with self.subTest(url=bad), self.assertRaises(ValueError):
                adguard.normalize_url(bad)


class CacheTests(unittest.TestCase):
    def test_refresh_merges_and_keeps_old_names_when_the_log_fails(self):
        answers = iter([LOG, ValueError("AdGuard Home is niet bereikbaar.")])

        def fetch():
            value = next(answers)
            if isinstance(value, Exception):
                raise value
            return value

        names = adguard.DnsNames(fetch)
        self.assertTrue(names.refresh())
        self.assertFalse(names.refresh())
        self.assertEqual(names.lookup("93.184.216.34"), "video.example.net")
        status = names.status()
        self.assertEqual((status["entries"], status["error"], status["error_code"]), (3, "AdGuard Home is niet bereikbaar.", "other"))
        self.assertIsNotNone(status["updated"], "tijdstip van de laatste geslaagde verversing blijft staan")

    def test_lookup_accepts_other_spellings_and_unknown_input(self):
        names = adguard.DnsNames(lambda: LOG)
        names.refresh()
        self.assertEqual(names.lookup("2606:2800:0220:0001:0248:1893:25c8:1946"), "video.example.net")
        for value in ("", "x", None, "10.0.0.1"):
            self.assertEqual(names.lookup(value), "")

    def test_the_cache_is_capped_and_newer_sightings_replace_older_names(self):
        batches = iter([{"data": [{"question": {"name": f"h{i}.example"}, "answer": [{"type": "A", "value": f"198.51.100.{i}"}]}
                                  for i in range(1, 6)]},
                        {"data": [{"question": {"name": "new.example"}, "answer": [{"type": "A", "value": "198.51.100.5"}]}]}])
        names = adguard.DnsNames(lambda: next(batches), max_entries=3)
        names.refresh()
        self.assertEqual(names.status()["entries"], 3)
        names.refresh()
        self.assertEqual(names.lookup("198.51.100.5"), "new.example")
        self.assertEqual(names.status()["entries"], 3)


class FakeAdGuard(BaseHTTPRequestHandler):
    seen = []
    mode = "ok"

    def log_message(self, *args):
        pass

    def do_GET(self):
        FakeAdGuard.seen.append((self.path, self.headers.get("Authorization")))
        if FakeAdGuard.mode == "denied":
            self.send_response(401)
            self.end_headers()
        elif FakeAdGuard.mode == "redirect":
            self.send_response(302)
            self.send_header("Location", "http://127.0.0.1:1/")
            self.end_headers()
        else:
            body = (b"{" if FakeAdGuard.mode == "garbage" else json.dumps(LOG).encode())
            self.send_response(200)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)


class FetchTests(unittest.TestCase):
    def setUp(self):
        FakeAdGuard.seen, FakeAdGuard.mode = [], "ok"
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), FakeAdGuard)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.url = f"http://127.0.0.1:{self.server.server_port}"

    def test_request_has_basic_auth_and_asks_for_all_statuses(self):
        self.assertEqual(adguard.parse_querylog(adguard.fetch_querylog(self.url, "ha", "geheim"))["198.51.100.9"], "old-style.example")
        path, auth = FakeAdGuard.seen[0]
        self.assertIn("/control/querylog?limit=1000&response_status=all", path)
        self.assertEqual(auth, "Basic aGE6Z2VoZWlt")

    def test_no_credentials_means_no_authorization_header(self):
        adguard.fetch_querylog(self.url)
        self.assertIsNone(FakeAdGuard.seen[0][1])

    def test_errors_are_readable_and_never_contain_the_address_or_password(self):
        for mode, text in (("denied", "inloggegevens"), ("redirect", "HTTP 302"), ("garbage", "onverwacht")):
            FakeAdGuard.mode = mode
            with self.subTest(mode=mode), self.assertRaises(ValueError) as raised:
                adguard.fetch_querylog(self.url, "ha", "geheim")
            self.assertIn(text, str(raised.exception))
            self.assertNotIn("geheim", str(raised.exception))
            self.assertNotIn(self.url, str(raised.exception))
        with self.assertRaises(ValueError) as raised:
            adguard.fetch_querylog("http://127.0.0.1:1")
        self.assertIn("niet bereikbaar", str(raised.exception))


class ReportTests(DatabaseCase):
    def setUp(self):
        super().setUp()
        self.names = adguard.DnsNames(lambda: LOG)
        self.names.refresh()
        with closing(monitor.database()) as db, db:
            db.execute("INSERT INTO app_destinations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                       ("@host:eth0", "2026-11-22", "93.184.216.34", 6, 443, "", "", 100, 200))
            db.execute("INSERT INTO app_destinations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                       ("@host:eth0", "2026-11-22", "198.51.100.50", 6, 443, "eigen.example", "TLS", 10, 10))
            db.execute("INSERT INTO app_destinations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                       ("@host:eth0", "2026-11-22", "203.0.113.5", 6, 443, "", "", 1, 1))
        self.add("2026-11-22T10", 5, 5, kind="peer", source="93.184.216.34")

    def destinations(self):
        data = monitor.report(date(2026, 11, 22), "day", "host", None, now=datetime(2026, 11, 22, 12, 0))
        return {row["ip"]: row for row in data["destinations"]}, data

    def test_without_adguard_nothing_changes(self):
        with patch.object(monitor, "DNS_NAMES", None):
            rows, data = self.destinations()
        self.assertEqual((rows["93.184.216.34"]["domain"], data["dns_names"]), ("", {"enabled": False}))

    def test_empty_domains_get_a_name_and_known_domains_are_kept(self):
        with patch.object(monitor, "DNS_NAMES", self.names):
            rows, data = self.destinations()
        self.assertEqual((rows["93.184.216.34"]["domain"], rows["93.184.216.34"]["evidence"]), ("video.example.net", "AdGuard Home"))
        self.assertEqual((rows["198.51.100.50"]["domain"], rows["198.51.100.50"]["evidence"]), ("eigen.example", "TLS"))
        self.assertEqual(rows["203.0.113.5"]["domain"], "")
        self.assertEqual(data["dns_names"]["enabled"], True)

    def test_peer_rows_get_a_dns_name(self):
        with patch.object(monitor, "DNS_NAMES", self.names):
            data = monitor.report(date(2026, 11, 22), "day", "peer", None, now=datetime(2026, 11, 22, 12, 0))
        self.assertEqual([(row["source"], row["dns_name"]) for row in data["rows"]], [("93.184.216.34", "video.example.net")])


class StartTests(unittest.TestCase):
    def test_a_bad_url_leaves_the_feature_off_and_unset_does_nothing(self):
        for value in ("", "ftp://x", "http://u:p@x"):
            with self.subTest(value=value), patch.object(monitor, "DNS_NAMES", None), \
                    patch.dict(monitor.SETTINGS, {"adguard_url": value}), patch("threading.Thread") as thread:
                monitor.start_dns_names()
                self.assertIsNone(monitor.DNS_NAMES)
                thread.assert_not_called()

    def test_a_good_url_starts_the_background_refresh(self):
        with patch.object(monitor, "DNS_NAMES", None), patch.dict(monitor.SETTINGS, {"adguard_url": "http://192.168.1.2:3000"}), \
                patch("threading.Thread") as thread:
            monitor.start_dns_names()
            self.assertIsInstance(monitor.DNS_NAMES, adguard.DnsNames)
            thread.return_value.start.assert_called_once()
            monitor.DNS_NAMES = None


if __name__ == "__main__":
    unittest.main()
