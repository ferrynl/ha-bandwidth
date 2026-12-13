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

    def test_existing_conversion_is_exact_and_idempotent(self):
        import sqlite3
        from health_codec import compress_existing
        db = sqlite3.connect(":memory:")
        try:
            for table in ("router_health", "modem_health"):
                db.execute("CREATE TABLE " + table + " (timestamp INTEGER PRIMARY KEY,payload TEXT NOT NULL)")
                db.execute("INSERT INTO " + table + " VALUES (?,?)",(123,'{"timestamp": 123, "text": "' + "repeat"*1000 + '"}'))
            db.commit()
            original = db.execute("SELECT payload FROM router_health").fetchone()[0]
            changed, saved = compress_existing(db)
            self.assertEqual(changed,2)
            self.assertGreater(saved,0)
            for table in ("router_health","modem_health"):
                packed = db.execute("SELECT payload FROM " + table).fetchone()[0]
                self.assertEqual(decode_text(packed),original)
            self.assertEqual(compress_existing(db),(0,0))
        finally:
            db.close()
