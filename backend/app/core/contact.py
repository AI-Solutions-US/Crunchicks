"""Validated contact details shared by accounts and orders."""

from __future__ import annotations

import re
from typing import Annotated

from pydantic import AfterValidator, Field, StringConstraints

_EMAIL = re.compile(r"[^\s@<>,;:\"()]+@[^\s@.<>,;:\"()]+(\.[^\s@.<>,;:\"()]+)+")


def _email(value: str) -> str:
    value = value.strip().lower()
    if not _EMAIL.fullmatch(value):
        raise ValueError("Enter a valid email address.")
    return value


def _us_phone(value: str) -> str:
    """Normalize a US number to +1XXXXXXXXXX."""

    digits = re.sub(r"[\s().+-]", "", value)
    if len(digits) == 11 and digits.startswith("1"):
        digits = digits[1:]
    if not re.fullmatch(r"[2-9][0-9]{2}[2-9][0-9]{6}", digits):
        raise ValueError("Enter a 10-digit US phone number.")
    return f"+1{digits}"


def _optional_us_phone(value: str | None) -> str | None:
    return _us_phone(value) if value and value.strip() else None


Email = Annotated[str, Field(max_length=254), AfterValidator(_email)]
Phone = Annotated[str, Field(max_length=30), AfterValidator(_us_phone)]
OptionalPhone = Annotated[
    str | None, Field(max_length=30), AfterValidator(_optional_us_phone)
]
