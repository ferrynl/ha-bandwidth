import io
import unittest
from email.message import Message
from unittest.mock import Mock
from migration_http import empty_request

class EmptyRequestTests(unittest.TestCase):
    def test_framing(self):
        for headers, body, expected in [
            ([], b"", True), ([("Content-Length","0")], b"", True),
            ([("Transfer-Encoding","chunked")], b"0\r\n\r\n", True),
            ([("Transfer-Encoding","chunked")], b"1\r\nx\r\n0\r\n\r\n", False),
            ([("Transfer-Encoding","chunked"),("Content-Length","0")], b"", False),
            ([("Content-Length","1")], b"x", False),
            ([("Content-Length","0"),("Content-Length","0")], b"", False),
            ([("Transfer-Encoding","gzip")], b"", False),
        ]:
            with self.subTest(headers=headers, body=body):
                h=Mock()
                h.headers=Message()
                for key,value in headers:
                    h.headers.add_header(key,value)
                h.rfile=io.BytesIO(body)
                self.assertEqual(empty_request(h),expected)
