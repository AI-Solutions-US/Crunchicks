from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

StaffRole = Literal["admin", "editor"]


@dataclass(frozen=True)
class StaffUser:
    id: str
    email: str
    display_name: str
    role: StaffRole


@dataclass(frozen=True)
class StaffCredentials:
    user: StaffUser
    password_hash: str
    active: bool


@dataclass(frozen=True)
class NewSession:
    token: str
    user: StaffUser
    max_age_seconds: int
