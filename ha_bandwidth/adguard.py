"""Namen bij IP-adressen uit het DNS-log van AdGuard Home.

AdGuard Home bewaart per vraag welke adressen het antwoord bevatte. Zo kan een IP-adres in de
lijsten een naam krijgen ("a1.nflxvideo.net" in plaats van alleen een nummer). Een adres kan op
meerdere namen horen (CDN's); we tonen de recentste. NextDNS geeft in zijn log de antwoorden niet
mee en kan hier dus niet voor dienen.
"""

import base64
import http.client
import ipaddress
import json
import logging
import threading
import time
from collections import OrderedDict
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import ProxyHandler, Request, build_opener

from openwrt import NoRedirect

SOURCE = "AdGuard Home"
MAX_ENTRIES = 20000
MAX_RESPONSE = 8 * 1024 * 1024
NAME_CHARACTERS = set("abcdefghijklmnopqrstuvwxyz0123456789-_.")


class AdGuardError(ValueError):
    """Een fout met een leesbare tekst en een korte code, zodat het dashboard hem kan vertalen."""

    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def normalize_url(value):
    """Geef de basis-URL van AdGuard Home terug, of een lege tekst als er niets (bruikbaars) is ingesteld."""
    value = (value or "").strip()
    if not value:
        return ""
    url = urlsplit(value)
    if (url.scheme not in ("http", "https") or not url.hostname or url.username is not None
            or url.query or url.fragment or url.path not in ("", "/")):
        raise ValueError("adguard_url moet een adres zijn als http://192.168.1.2:3000, zonder pad of inloggegevens.")
    return f"{url.scheme}://{url.netloc}"


def clean_name(value):
    if not isinstance(value, str):
        return ""
    value = value.strip().lower().rstrip(".")
    return value if 0 < len(value) <= 253 and set(value) <= NAME_CHARACTERS else ""


def address_key(value):
    try:
        return ipaddress.ip_address(str(value).strip()).compressed
    except ValueError:
        return ""


def parse_querylog(payload):
    """Zet een antwoord van /control/querylog om in {ip: naam}. De recentste vraag wint (het log loopt van nieuw naar oud)."""
    names = {}
    entries = payload.get("data") if isinstance(payload, dict) else None
    for entry in entries if isinstance(entries, list) else []:
        if not isinstance(entry, dict):
            continue
        question = entry.get("question") if isinstance(entry.get("question"), dict) else {}
        name = clean_name(question.get("name") or question.get("host"))
        answers = entry.get("answer")
        if not name or not isinstance(answers, list):
            continue
        for answer in answers:
            if not isinstance(answer, dict) or answer.get("type") not in ("A", "AAAA"):
                continue
            address = address_key(answer.get("value"))
            if not address:
                continue
            ip = ipaddress.ip_address(address)
            if ip.is_unspecified or ip.is_multicast:  # 0.0.0.0 is hoe AdGuard geblokkeerde vragen beantwoordt
                continue
            names.setdefault(address, name)
    return names


def fetch_querylog(base_url, username="", password="", limit=1000, timeout=5):
    """Haal het recente DNS-log op. Geeft de ruwe JSON terug; fouten zijn ValueError met een leesbare tekst."""
    base = normalize_url(base_url)
    if not base:
        raise AdGuardError("not_set", "adguard_url is niet ingesteld.")
    headers = {"Accept": "application/json"}
    if username:
        token = base64.b64encode(f"{username}:{password}".encode()).decode()
        headers["Authorization"] = "Basic " + token
    request = Request(f"{base}/control/querylog?" + urlencode({"limit": int(limit), "response_status": "all"}), headers=headers)
    opener = build_opener(ProxyHandler({}), NoRedirect())
    try:
        with opener.open(request, timeout=timeout) as response:
            raw = response.read(MAX_RESPONSE + 1)
    except HTTPError as error:
        if error.code in (401, 403):
            raise AdGuardError("auth", "AdGuard Home accepteert de ingestelde inloggegevens niet.") from None
        raise AdGuardError("http", f"AdGuard Home gaf HTTP {error.code}.") from None
    except (OSError, http.client.HTTPException):
        raise AdGuardError("unreachable", "AdGuard Home is niet bereikbaar.") from None
    if len(raw) > MAX_RESPONSE:
        raise AdGuardError("too_large", "AdGuard Home gaf een te groot antwoord.")
    try:
        return json.loads(raw)
    except ValueError:
        raise AdGuardError("bad_response", "AdGuard Home gaf een onverwacht antwoord.") from None


class DnsNames:
    """Bewaart de recentste naam per IP-adres. Veilig te gebruiken vanuit meerdere threads."""

    def __init__(self, fetch, max_entries=MAX_ENTRIES, clock=time.time):
        self.fetch = fetch
        self.max_entries = max_entries
        self.clock = clock
        self.lock = threading.Lock()
        self.names = OrderedDict()
        self.error = None
        self.error_code = None
        self.updated = None

    def refresh(self):
        try:
            found = parse_querylog(self.fetch())
        except ValueError as error:
            with self.lock:
                self.error, self.error_code = str(error), getattr(error, "code", "other")
            return False
        with self.lock:
            for address, name in found.items():
                self.names[address] = name
                self.names.move_to_end(address)
            while len(self.names) > self.max_entries:
                self.names.popitem(last=False)
            self.error = self.error_code = None
            self.updated = self.clock()
        return True

    def lookup(self, address):
        key = address_key(address)
        with self.lock:
            return self.names.get(key, "") if key else ""

    def status(self):
        with self.lock:
            return {"enabled": True, "entries": len(self.names), "error": self.error,
                    "error_code": self.error_code, "updated": self.updated}


def refresh_loop(names, interval=120, stop=None, immediate=True):
    """Ververs het log elke `interval` seconden. Een fout wordt één keer per wijziging gelogd.

    Met immediate=False wacht de eerste ronde, omdat de aanroeper net zelf ververst heeft."""
    stop = stop or threading.Event()
    last_error = None
    if not immediate and stop.wait(interval):
        return
    while not stop.is_set():
        names.refresh()
        if names.error != last_error:
            last_error = names.error
            if last_error:
                logging.warning("DNS-namen: %s", last_error)
            else:
                logging.info("DNS-namen uit AdGuard Home worden gelezen")
        stop.wait(interval)
