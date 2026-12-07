import base64
import hashlib
import hmac
import http.client
import json
import os
import ssl
import struct
import time
from urllib.parse import urlparse

SECRET_FILE = os.path.join(os.path.dirname(__file__), ".admin_secret")


def totp(secret):
    key = base64.b32decode(secret + "=" * (-len(secret) % 8))
    counter = struct.pack(">Q", int(time.time()) // 30)
    digest = hmac.new(key, counter, hashlib.sha1).digest()
    offset = digest[-1] & 15
    number = struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF
    return str(number % 1000000).zfill(6)


class Session:
    """One keep-alive connection with its own login cookie."""

    def __init__(self, base):
        url = urlparse(base)
        self.host = url.hostname
        self.port = url.port
        self.https = url.scheme == "https"
        self.cookie = None
        self.conn = None

    def _connect(self):
        if self.https:
            context = ssl._create_unverified_context()
            self.conn = http.client.HTTPSConnection(self.host, self.port, context=context, timeout=30)
        else:
            self.conn = http.client.HTTPConnection(self.host, self.port, timeout=30)

    def call(self, method, path, body=None):
        if self.conn is None:
            self._connect()
        headers = {}
        data = None
        if body is not None:
            data = json.dumps(body)
            headers["Content-Type"] = "application/json"
        if self.cookie:
            headers["Cookie"] = self.cookie
        try:
            self.conn.request(method, path, body=data, headers=headers)
            response = self.conn.getresponse()
        except (http.client.HTTPException, OSError):
            self.conn.close()
            self._connect()
            self.conn.request(method, path, body=data, headers=headers)
            response = self.conn.getresponse()
        raw = response.read()
        for name, value in response.getheaders():
            if name.lower() == "set-cookie" and value.startswith("MotoCare.Auth="):
                self.cookie = value.split(";")[0]
        try:
            parsed = json.loads(raw) if raw else None
        except ValueError:
            parsed = None
        return response.status, parsed, len(raw)

    def login(self, email, password):
        status, body, _ = self.call("POST", "/api/auth/login", {"email": email, "password": password})
        if status != 200:
            raise SystemExit(f"Login failed for {email}: {status} {body}")
        return body

    def login_admin(self, email, password):
        body = self.login(email, password)
        if body and body.get("mfaRequired"):
            secret = body.get("setupKey")
            if secret:
                with open(SECRET_FILE, "w") as f:
                    f.write(secret)
            elif os.path.exists(SECRET_FILE):
                secret = open(SECRET_FILE).read().strip()
            else:
                secret = os.environ.get("ADMIN_TOTP_SECRET")
            if not secret:
                raise SystemExit("Admin MFA is already set up. Put the secret in perf/.admin_secret or ADMIN_TOTP_SECRET.")
            status, body, _ = self.call("POST", "/api/auth/login",
                                        {"email": email, "password": password, "code": totp(secret)})
            if status != 200:
                raise SystemExit(f"Admin MFA login failed: {status} {body}")
        return body
