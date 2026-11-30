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
    with socket.socket(socket.AF_INET6, socket.SOCK_DGRAM) as connection:
        connection.settimeout(TIMEOUT)
        connection.connect((host, 53))
        connection.send(query)
        return connection.recv(4096)


def probe(profile, method):
    host = endpoints(profile)[method]
    samples = []
    for name in DNS_NAMES:
        query = dns_query(name)
        started = time.monotonic()
        try:
            answer = exchange(method, host, profile, query)
            if answer_ok(query, answer):
                samples.append((time.monotonic() - started) * 1000)
        except (OSError, http.client.HTTPException):
            continue
    return {"method": method, "sent": len(DNS_NAMES), "received": len(samples),
            "avg_ms": round(mean(samples), 1) if samples else None,
            "max_ms": round(max(samples), 1) if samples else None}


if __name__ == "__main__":
    profile, method = sys.argv[1:]
    if profile_id(profile) != profile or not profile or method not in METHODS:
        sys.exit(2)
    print(json.dumps(probe(profile, method)))
