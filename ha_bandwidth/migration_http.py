"""Validate an empty HTTP request, including an ingress-proxied empty chunk."""
def empty_request(handler):
    lengths = handler.headers.get_all("Content-Length", [])
    encodings = handler.headers.get_all("Transfer-Encoding", [])
    if not encodings:
        return not lengths or (len(lengths) == 1 and lengths[0].strip() == "0")
    if lengths or len(encodings) != 1 or encodings[0].strip().lower() != "chunked":
        return False
    # Never leave unread framing on a persistent connection.
    handler.close_connection = True
    previous = handler.connection.gettimeout()
    try:
        handler.connection.settimeout(3)
        return handler.rfile.read(5) == b"0\r\n\r\n"
    except OSError:
        return False
    finally:
        handler.connection.settimeout(previous)
