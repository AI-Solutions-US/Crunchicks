from __future__ import annotations

import re
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

from app.core.passwords import MAX_LENGTH
from app.features.customers.models import Customer

MIN_PASSWORD_LENGTH = 10

_EMAIL = re.compile(r"[^\s@<>,;:\"()]+@[^\s@.<>,;:\"()]+(\.[^\s@.<>,;:\"()]+)+")


def _email(value: str) -> str:
    value = value.strip().lower()
    if not _EMAIL.fullmatch(value):
        raise ValueError("Enter a valid email address.")
    return value


def _us_phone(value: str | None) -> str | None:
    """Normalize a US number to +1XXXXXXXXXX."""

    if value is None or not value.strip():
        return None
    digits = re.sub(r"[\s().+-]", "", value)
    if len(digits) == 11 and digits.startswith("1"):
        digits = digits[1:]
    if not re.fullmatch(r"[2-9][0-9]{2}[2-9][0-9]{6}", digits):
        raise ValueError("Enter a 10-digit US phone number.")
    return f"+1{digits}"


Email = Annotated[str, Field(max_length=254), AfterValidator(_email)]
Phone = Annotated[str | None, Field(max_length=30), AfterValidator(_us_phone)]
Name = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)
]
NewPassword = Annotated[
    str, Field(min_length=MIN_PASSWORD_LENGTH, max_length=MAX_LENGTH)
]


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class UpdateProfileRequest(_ApiModel):
    first_name: Name
    last_name: Name
    phone: Phone = None


class RegisterRequest(UpdateProfileRequest):
    email: Email
    password: NewPassword


class CustomerSignInRequest(_ApiModel):
    email: Email
    password: str = Field(min_length=1, max_length=MAX_LENGTH)


class ChangeCustomerPasswordRequest(_ApiModel):
    current_password: str = Field(min_length=1, max_length=MAX_LENGTH)
    new_password: NewPassword


class CustomerResponse(_ApiModel):
    id: str
    email: str
    first_name: str
    last_name: str
    phone: str | None

    @classmethod
    def from_customer(cls, customer: Customer) -> "CustomerResponse":
        return cls(**vars(customer))
