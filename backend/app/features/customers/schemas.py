from __future__ import annotations

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

from app.core.contact import Email, OptionalPhone
from app.core.passwords import MAX_LENGTH
from app.features.customers.models import Customer

MIN_PASSWORD_LENGTH = 10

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
    phone: OptionalPhone = None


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
