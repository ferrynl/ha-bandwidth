import json
import os
import stat
import threading
import unittest
from http.server import ThreadingHTTPServer
from unittest.mock import patch

import adguard
import app_settings
import monitor
from local_http import local_request
from test_adguard import FakeAdGuard
from test_calibration_backup_cards import DatabaseCase

GOOD = {"Content-Type": "application/json", "X-HA-Bandwidth-Settings": "1"}


class CleanTests(unittest.TestCase):
    def test_valid_forms(self):
        self.assertEqual(app_settings.clean_adguard({"url": " http://10.0.0.2:3000/ ", "username": "ha", "password": "x"}),
                         ({"url": "http://10.0.0.2:3000", "username": "ha", "password": "x"}, None))
        self.assertEqual(app_settings.clean_adguard({"url": ""})[0], {"url": "", "username": "", "password": ""})

    def test_password_none_keeps_the_stored_one_and_empty_clears_it(self):
        self.assertEqual(app_settings.clean_adguard({"url": "http://h", "username": "a"}, "oud")[0]["password"], "oud")
        self.assertEqual(app_settings.clean_adguard({"url": "http://h", "username": "a", "password": None}, "oud")[0]["password"], "oud")
        self.assertEqual(app_settings.clean_adguard({"url": "http://h", "username": "a", "password": ""}, "oud")[0]["password"], "")

    def test_invalid_input(self):
        for bad in (None, [], {"url": 5}, {"url": "ftp://x"}, {"url": "http://u:p@h"}, {"url": "http://h", "username": "a:b"},
                    {"url": "http://h", "username": 5}, {"url": "http://h", "username": "x" * 201},
                    {"url": "http://h", "username": "a\nb"}, {"url": "http://h", "password": 5}, {"url": "http://h", "password": "x" * 501},
                    {"url": "http://h", "password": "a\x00b"}):
            with self.subTest(bad=bad):
                self.assertIsNotNone(app_settings.clean_adguard(bad)[1])

    def test_saved_file_is_private_and_invalid_parts_are_dropped_on_load(self):
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "app-settings.json"
            app_settings.save(path, {"adguard": {"url": "http://h", "username": "a", "password": "p"}})
            self.assertEqual(stat.S_IMODE(os.stat(path).st_mode), 0o600)
            self.assertEqual(app_settings.load(path)["adguard"]["password"], "p")
            path.write_text(json.dumps({"adguard": {"url": "http://u:p@h", "username": "", "password": ""}, "retention_days": 90}))
            self.assertEqual(app_settings.load(path), {"retention_days": 90})


class Fixture(DatabaseCase):
    def setUp(self):
        super().setUp()
        FakeAdGuard.seen, FakeAdGuard.mode = [], "ok"
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), FakeAdGuard)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.url = f"http://127.0.0.1:{self.server.server_port}"
        for patcher in (patch.object(adguard, "refresh_loop", lambda *args, **kwargs: None), patch.object(monitor, "DNS_NAMES", None),
                        patch.object(monitor, "DNS_STOP", None),
                        patch.dict(monitor.SETTINGS, {"adguard_url": "", "adguard_username": "", "adguard_password": ""})):
            patcher.start()
            self.addCleanup(patcher.stop)


class ChangeTests(Fixture):
    def test_saving_connects_immediately_and_reports_the_result_without_the_password(self):
        code, state = monitor.change_adguard({"url": self.url, "username": "ha", "password": "geheim"})
        self.assertEqual(code, 200)
        self.assertEqual((state["enabled"], state["entries"], state["error"], state["has_password"], state["from_settings_page"]),
                         (True, 3, None, True, True))
        self.assertIsNotNone(state["updated"])
        self.assertNotIn("geheim", json.dumps(state))
        self.assertEqual(FakeAdGuard.seen[0][1], "Basic aGE6Z2VoZWlt")
        self.assertEqual(monitor.DNS_NAMES.lookup("93.184.216.34"), "video.example.net")

    def test_saved_settings_beat_configuration_and_an_empty_address_turns_it_off(self):
        with patch.dict(monitor.SETTINGS, {"adguard_url": self.url}):
            monitor.start_dns_names()
            self.assertIsNotNone(monitor.DNS_NAMES)
            code, state = monitor.change_adguard({"url": ""})
            self.assertEqual((code, state["enabled"], state["url"]), (200, False, ""))
            self.assertIsNone(monitor.DNS_NAMES)

    def test_the_password_is_kept_unless_changed_or_cleared(self):
        monitor.change_adguard({"url": self.url, "username": "ha", "password": "geheim"})
        monitor.change_adguard({"url": self.url, "username": "ha"})
        self.assertEqual(monitor.load_app_settings()["adguard"]["password"], "geheim")
        state = monitor.change_adguard({"url": self.url, "username": "ha", "password": ""})[1]
        self.assertEqual((monitor.load_app_settings()["adguard"]["password"], state["has_password"]), ("", False))

    def test_a_wrong_login_is_saved_but_reported(self):
        FakeAdGuard.mode = "denied"
        code, state = monitor.change_adguard({"url": self.url, "username": "ha", "password": "fout"})
        self.assertEqual((code, state["enabled"], state["error_code"]), (200, True, "auth"))
        self.assertNotIn("fout", json.dumps(state))
        self.assertEqual(monitor.load_app_settings()["adguard"]["url"], self.url)

    def test_an_unreachable_server_is_reported(self):
        state = monitor.change_adguard({"url": "http://127.0.0.1:1"})[1]
        self.assertEqual((state["entries"], state["error_code"]), (0, "unreachable"))

    def test_invalid_input_saves_nothing(self):
        for bad in ({"url": "ftp://x"}, {"url": "http://h", "username": "a:b"}, None):
            self.assertEqual(monitor.change_adguard(bad)[0], 400)
        self.assertNotIn("adguard", monitor.load_app_settings())

    def test_a_bad_address_in_configuration_is_shown_in_the_state(self):
        with patch.dict(monitor.SETTINGS, {"adguard_url": "ftp://x"}):
            error = monitor.start_dns_names()
            state = monitor.adguard_state(error)
        self.assertEqual((state["enabled"], state["error_code"]), (False, "address"))

    def test_restarting_stops_the_previous_refresh_loop(self):
        monitor.change_adguard({"url": self.url})
        first = monitor.DNS_STOP
        monitor.change_adguard({"url": self.url})
        self.assertTrue(first.is_set())
        self.assertFalse(monitor.DNS_STOP.is_set())


class HttpTests(Fixture):
    def setUp(self):
        super().setUp()

        class ViaProxy(monitor.Dashboard):
            client_address = property(lambda self: ("172.30.32.2", 0), lambda self, value: None)

        self.proxied = ThreadingHTTPServer(("127.0.0.1", 0), ViaProxy)
        threading.Thread(target=self.proxied.serve_forever, daemon=True).start()
        self.addCleanup(self.proxied.server_close)
        self.addCleanup(self.proxied.shutdown)

    def call(self, method, body=None, headers=None):
        status, raw = local_request(self.proxied.server_port, method, "/api/settings/adguard",
                                    None if body is None else json.dumps(body).encode(), headers)
        return status, json.loads(raw) if status < 300 else None

    def test_post_needs_the_header_and_get_never_returns_the_password(self):
        self.assertEqual(self.call("POST", {"url": self.url}, {"Content-Type": "application/json"})[0], 403)
        self.assertEqual(self.call("POST", {"url": "ftp://x"}, GOOD)[0], 400)
        self.assertEqual(self.call("POST", {"url": self.url, "username": "ha", "password": "geheim"}, GOOD)[0], 200)
        status, state = self.call("GET")
        self.assertEqual((status, state["has_password"], state["entries"]), (200, True, 3))
        self.assertNotIn("geheim", json.dumps(state))
        self.assertNotIn("password", state)


if __name__ == "__main__":
    unittest.main()
