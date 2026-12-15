from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field

from app.features.staff.models import StaffRole, StaffUser
from app.features.staff.passwords import MAX_LENGTH, MIN_LENGTH


class SignInRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=MAX_LENGTH)


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    current_password: str = Field(
        alias="currentPassword", min_length=1, max_length=MAX_LENGTH
    )
    new_password: str = Field(
        alias="newPassword", min_length=MIN_LENGTH, max_length=MAX_LENGTH
    )


class StaffUserResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    email: str
    display_name: str = Field(alias="displayName")
    role: StaffRole

    @classmethod
    def from_user(cls, user: StaffUser) -> "StaffUserResponse":
        return cls(
            id=user.id,
            email=user.email,
            display_name=user.display_name,
            role=user.role,
        )
