"""Password hashing that works both on CPython and in a Cloudflare Worker.

The Worker runtime (Pyodide) has no OpenSSL, so `hashlib.pbkdf2_hmac` does not
exist there and Web Crypto is used instead. Cloudflare limits Web Crypto PBKDF2
to 100,000 iterations, which is below current guidance for human-chosen
passwords. `scripts.d1.staff` therefore generates random passwords by default,
chosen passwords need 12 characters, and sign-in is throttled.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets

ITERATIONS = 100_000
MIN_LENGTH = 12
MAX_LENGTH = 128
_SCHEME = "pbkdf2_sha256"


async def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = await _derive(password, salt, ITERATIONS)
    return f"{_SCHEME}${ITERATIONS}${salt.hex()}${digest.hex()}"


async def verify_password(password: str, encoded: str) -> bool:
    try:
        scheme, iterations, salt, expected = encoded.split("$")
        if scheme != _SCHEME:
            return False
        digest = await _derive(password, bytes.fromhex(salt), int(iterations))
        return hmac.compare_digest(digest, bytes.fromhex(expected))
    except ValueError:
        return False


async def _derive(password: str, salt: bytes, iterations: int) -> bytes:
    secret = password.encode("utf-8")
    if hasattr(hashlib, "pbkdf2_hmac"):
        return hashlib.pbkdf2_hmac("sha256", secret, salt, iterations)

    from js import Object, crypto
    from pyodide.ffi import to_js

    key = await crypto.subtle.importKey(
        "raw", to_js(secret), "PBKDF2", False, to_js(["deriveBits"])
    )
    algorithm = to_js(
        {
            "name": "PBKDF2",
            "hash": "SHA-256",
            "salt": salt,
            "iterations": iterations,
        },
        dict_converter=Object.fromEntries,
    )
    return (await crypto.subtle.deriveBits(algorithm, key, 256)).to_bytes()
