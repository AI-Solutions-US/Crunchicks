from __future__ import annotations

from decimal import Decimal
from typing import Annotated

from pydantic import BeforeValidator


def _identifier(value: object) -> str:
    return str(value)


def _decimal_amount(value: object) -> Decimal:
    if isinstance(value, Decimal):
        return value
    # Money is stored as exact decimal text; never round-trip through float.
    return Decimal(str(value))


Identifier = Annotated[str, BeforeValidator(_identifier)]
DecimalAmount = Annotated[Decimal, BeforeValidator(_decimal_amount)]
