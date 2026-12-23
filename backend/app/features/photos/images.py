"""Recognizes image files by their content, not by a name or a claimed type.

Written out by hand because the Cloudflare Worker has no imaging library, and
only the format and size are needed.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ImageInfo:
    extension: str
    width: int
    height: int


CONTENT_TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}


def inspect_image(data: bytes) -> ImageInfo | None:
    """Format and size of a complete JPEG, PNG, or still WebP file, or None."""

    for extension, read in (("jpg", _jpeg), ("png", _png), ("webp", _webp)):
        size = read(data)
        if size is not None:
            width, height = size
            return ImageInfo(extension, width, height) if width and height else None
    return None


def _png(data: bytes) -> tuple[int, int] | None:
    if not data.startswith(b"\x89PNG\r\n\x1a\n") or data[12:16] != b"IHDR":
        return None
    if data[-8:-4] != b"IEND":
        return None
    return _big(data[16:20]), _big(data[20:24])


def _jpeg(data: bytes) -> tuple[int, int] | None:
    if not data.startswith(b"\xff\xd8\xff") or not data.endswith(b"\xff\xd9"):
        return None
    position = 2
    while position + 9 < len(data) and data[position] == 0xFF:
        marker = data[position + 1]
        # Start-of-frame markers, without DHT (C4), JPG (C8), and DAC (CC).
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            return _big(data[position + 7 : position + 9]), _big(
                data[position + 5 : position + 7]
            )
        length = _big(data[position + 2 : position + 4])
        if length < 2:
            return None
        position += 2 + length
    return None


def _webp(data: bytes) -> tuple[int, int] | None:
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP" or len(data) < 30:
        return None
    if _little(data[4:8]) + 8 != len(data):
        return None
    chunk = data[12:16]
    if chunk == b"VP8X":
        if data[20] & 0x02:  # animated
            return None
        return _little(data[24:27]) + 1, _little(data[27:30]) + 1
    if chunk == b"VP8L" and data[20] == 0x2F:
        bits = _little(data[21:25])
        return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    if chunk == b"VP8 " and data[23:26] == b"\x9d\x01\x2a":
        return _little(data[26:28]) & 0x3FFF, _little(data[28:30]) & 0x3FFF
    return None


def _big(data: bytes) -> int:
    return int.from_bytes(data, "big")


def _little(data: bytes) -> int:
    return int.from_bytes(data, "little")
