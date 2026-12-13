"""Lossless bounded health payload encoding; compatible with legacy JSON text."""
import json
import zlib

LIMIT = 98304
MAGIC = b"HBZ1"

def encode(value, limit=LIMIT):
    text = json.dumps(value, separators=(",", ":"), ensure_ascii=True)
    raw = text.encode("utf-8")
    if len(raw) > limit:
        return text
    packed = MAGIC + zlib.compress(raw, 6)
    return packed if len(packed) < len(raw) else text

def decode_text(value, limit=LIMIT):
    if isinstance(value, str):
        if len(value.encode("utf-8")) > limit:
            raise ValueError("Health payload too large")
        return value
    if not isinstance(value, bytes) or not value.startswith(MAGIC) or len(value) > limit:
        raise ValueError("Unsupported health payload")
    try:
        stream = zlib.decompressobj()
        raw = stream.decompress(value[len(MAGIC):], limit + 1)
        if len(raw) > limit or not stream.eof or stream.unused_data or stream.unconsumed_tail:
            raise ValueError("Invalid compressed health payload")
        return raw.decode("utf-8")
    except (zlib.error, UnicodeError) as error:
        raise ValueError("Invalid compressed health payload") from error

def decode(value, limit=LIMIT):
    result = json.loads(decode_text(value, limit))
    if not isinstance(result, dict):
        raise ValueError("Health payload must be an object")
    return result

def compress_existing(db):
    """Atomic lossless conversion of known health tables. Never discard an invalid legacy row."""
    changed = saved = 0
    with db:
        db.execute("BEGIN IMMEDIATE")
        for select, update, limit in (
            ("SELECT timestamp,payload FROM router_health WHERE typeof(payload)='text' ORDER BY timestamp",
             "UPDATE router_health SET payload=? WHERE timestamp=?", LIMIT),
            ("SELECT timestamp,payload FROM modem_health WHERE typeof(payload)='text' ORDER BY timestamp",
             "UPDATE modem_health SET payload=? WHERE timestamp=?", 32768),
        ):
            cursor = db.execute(select)
            while rows := cursor.fetchmany(128):
                for timestamp, text in rows:
                    raw = text.encode("utf-8")
                    if len(raw) > limit:
                        continue
                    packed = MAGIC + zlib.compress(raw, 6)
                    if len(packed) >= len(raw):
                        continue
                    if decode_text(packed, limit) != text:
                        raise ValueError("Compression verification failed")
                    db.execute(update, (packed, timestamp))
                    changed += 1
                    saved += len(raw) - len(packed)
    return changed, saved
