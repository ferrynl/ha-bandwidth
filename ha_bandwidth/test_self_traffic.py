import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import Mock

from monitor import deltas, read_apps


class SelfTrafficTest(unittest.TestCase):
    def test_only_own_host_container_gets_separate_counters(self):
        own = {"Id": "own", "Names": ["/app_example_ha_bandwidth"], "HostConfig": {"NetworkMode": "host"}}
        core = {"Id": "core", "Names": ["/homeassistant"], "HostConfig": {"NetworkMode": "host"}}
        counter = Mock(container_id="own")
        name = "app_example_ha_bandwidth"
        counter.reading.side_effect = [
            ("generation", "app", name, "HA-Bandwidth", 100, 200),
            ("generation", "app", name, "HA-Bandwidth", 130, 270),
            PermissionError("BPF lookup denied"),
        ]
        with ThreadPoolExecutor() as pool:
            first, _, _ = read_apps(pool, [own, core], counter)
            second, shared, unavailable = read_apps(pool, [own, core], counter)
            failed, fallback, _ = read_apps(pool, [own, core], counter)

        self.assertEqual(shared, ["homeassistant"])
        self.assertFalse(unavailable)
        self.assertEqual(failed, [])
        self.assertEqual(fallback, [name, "homeassistant"])
        previous, _ = deltas(first, {})
        _, measurements = deltas(second, previous)
        self.assertEqual(measurements, [("app", name, "HA-Bandwidth", 30, 70)])
