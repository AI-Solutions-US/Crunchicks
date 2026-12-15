from __future__ import annotations

import re
import unicodedata


def slugify(value: str) -> str:
    """Lowercase ASCII identifier; empty when nothing usable remains."""

    ascii_value = (
        unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    )
    return re.sub(r"[^a-zA-Z0-9]+", "-", ascii_value).strip("-").lower()
