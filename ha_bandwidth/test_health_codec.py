import unittest
import zlib
from health_codec import encode, decode, decode_text, MAGIC

class HealthCodecTests(unittest.TestCase):
    def test_roundtrip(self):
        value = {"timestamp": 123, "values": ["é", -12.4, None, True], "repeat": "hello" * 1000}
        packed = encode(value)
        self.assertIsInstance(packed, bytes)
        self.assertEqual(decode(packed), value)
        self.assertLess(len(packed), len(str(value)))
    def test_legacy(self):
        self.assertEqual(decode('{"timestamp":123}'), {"timestamp":123})
    def test_corrupt_and_bounded(self):
        for value in (b"bad", MAGIC+b"bad", MAGIC+zlib.compress(b"x"*100000), MAGIC+zlib.compress(b"{}")+b"x", MAGIC+zlib.compress(b"{}")[:-1]):
            with self.subTest(value=value[:10]), self.assertRaises(ValueError):
                decode_text(value)
    def test_not_object(self):
        with self.assertRaises(ValueError):
            decode("[]")
