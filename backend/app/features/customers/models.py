from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Customer:
    id: str
    email: str
    first_name: str
    last_name: str
    phone: str | None


@dataclass(frozen=True)
class CustomerCredentials:
    customer: Customer
    password_hash: str
    active: bool


@dataclass(frozen=True)
class CustomerSession:
    token: str
    customer: Customer
    max_age_seconds: int
