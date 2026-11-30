"""Bounded DNS probes against the configured NextDNS profile."""

import http.client
import ipaddress
import json
import re
import secrets
import socket
import ssl
import struct
import sys
import time
from statistics import mean


DNS_NAMES = ("example.com.", "iana.org.")
METHODS = ("doh", "dot", "ipv6_primary", "ipv6_secondary")
IPV4_RANGES = {"ipv4_primary": ipaddress.IPv4Network("45.90.28.0/24"),
               "ipv4_secondary": ipaddress.IPv4Network("45.90.30.0/24")}
TIMEOUT = 2
HEADER = struct.Struct("!6H")


def profile_id(value):
    if isinstance(value, str) and re.fullmatch(r"[0-9a-f]{6}", value.strip(), re.I):
        return value.strip().lower()
    return ""


def endpoints(profile):
    suffix = f":{profile[:2]}:{profile[2:]}"
    return {"doh": "dns.nextdns.io", "dot": f"{profile}.dns.nextdns.io",
            "ipv6_primary": str(ipaddress.IPv6Address("2a07:a8c0:" + suffix)),
            "ipv6_secondary": str(ipaddress.IPv6Address("2a07:a8c1:" + suffix))}


def ipv4_address(method, value):
    if not isinstance(value, str):
        return ""
    try:
        address = ipaddress.IPv4Address(value.strip())
    except ValueError:
        return ""
    return str(address) if address in IPV4_RANGES[method] else ""


def dns_query(name):
    query_id = secrets.randbits(16)
    labels = b"".join(bytes([len(label)]) + label.encode("ascii") for label in name.rstrip(".").split("."))
    return HEADER.pack(query_id, 0x0100, 1, 0, 0, 0) + labels + b"\x00" + struct.pack("!HH", 1, 1)


def answer_ok(query, answer):
    if len(answer) < HEADER.size:
        return False
    query_id, flags, questions, answers, _, _ = HEADER.unpack_from(answer)
    question = query[HEADER.size:]
    return (query_id == int.from_bytes(query[:2], "big") and flags & 0x820F == 0x8000
            and questions == 1 and answers > 0 and answer[HEADER.size:].startswith(question)
            and len(answer) > len(query))


def exchange(method, host, profile, query):
    if method == "doh":
        connection = http.client.HTTPSConnection(host, timeout=TIMEOUT)
        try:
            connection.request("POST", "/" + profile, body=query, headers={
                "Content-Type": "application/dns-message", "Accept": "application/dns-message",
            })
            response = connection.getresponse()
            if response.status == 200 and response.getheader("Content-Type", "").split(";")[0].strip().lower() == "application/dns-message":
                return response.read(4096)
            return b""
        finally:
            connection.close()
    if method == "dot":
        with socket.create_connection((host, 853), timeout=TIMEOUT) as connection:
            with ssl.create_default_context().wrap_socket(connection, server_hostname=host) as tls:
                tls.sendall(struct.pack("!H", len(query)) + query)
                with tls.makefile("rb") as response:
                    length = response.read(2)
                    if len(length) != 2 or int.from_bytes(length, "big") > 4096:
                        return b""
                    return response.read(int.from_bytes(length, "big"))
    family = socket.AF_INET if method in IPV4_RANGES else socket.AF_INET6
    with socket.socket(family, socket.SOCK_DGRAM) as connection:
        connection.settimeout(TIMEOUT)
        connection.connect((host, 53))
        connection.send(query)
        return connection.recv(4096)


def probe(profile, method, address="", duration=0, origin=None):
    host = address if method in IPV4_RANGES else endpoints(profile)[method]
    origin = time.monotonic() if origin is None else origin
    points = []
    for round_index in range(3 if duration else 1):
        delay = origin + duration * round_index / 3 - time.monotonic()
        if delay > 0:
            time.sleep(delay)
        for name in DNS_NAMES:
            query = dns_query(name)
            started = time.monotonic()
            latency = None
            try:
                answer = exchange(method, host, profile, query)
                if answer_ok(query, answer):
                    latency = round((time.monotonic() - started) * 1000, 1)
            except (OSError, http.client.HTTPException):
                pass
            points.append({"elapsed_s": round(started - origin, 3), "ms": latency})
    values = [point["ms"] for point in points]
    samples = [value for value in values if value is not None]
    differences = [abs(current - previous) for previous, current in zip(values, values[1:])
                   if previous is not None and current is not None]
    result = {"method": method, "sent": len(points), "received": len(samples), "samples": points,
              "avg_ms": round(mean(samples), 1) if samples else None,
              "max_ms": round(max(samples), 1) if samples else None,
              "jitter_ms": round(mean(differences), 1) if differences else None}
    if address:
        result["address"] = address
    return result


if __name__ == "__main__":
    profile, method, address, duration, origin = sys.argv[1:]
    if method in IPV4_RANGES:
        if not ipv4_address(method, address) or ipv4_address(method, address) != address:
            sys.exit(2)
    elif method not in METHODS or not profile or profile_id(profile) != profile or address:
        sys.exit(2)
    print(json.dumps(probe(profile, method, address, int(duration), float(origin))))
