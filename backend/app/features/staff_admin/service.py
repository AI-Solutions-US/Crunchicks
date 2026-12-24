from __future__ import annotations

import secrets

from app.core.errors import ApplicationError
from app.core.passwords import hash_password
from app.db.d1 import Row
from app.features.staff.models import StaffUser
from app.features.staff_admin.repository import D1StaffAdminRepository


class StaffNotFoundError(ApplicationError):
    status_code = 404
    code = "staff_not_found"
    message = "This staff account no longer exists."


class StaffExistsError(ApplicationError):
    status_code = 409
    code = "staff_exists"
    message = "An account with this email already exists."


class OwnAccountError(ApplicationError):
    status_code = 409
    code = "own_account"
    message = "You cannot do this to your own account. Ask another administrator."


class StaffEditConflictError(ApplicationError):
    status_code = 409
    code = "edit_conflict"
    message = "This account was changed by someone else. Reload and try again."


class StaffAdminService:
    """Account management. Passwords are generated here and returned once."""

    def __init__(self, repository: D1StaffAdminRepository) -> None:
        self._repository = repository

    async def list_accounts(self) -> list[Row]:
        return await self._repository.list_accounts()

    async def create(
        self, actor: StaffUser, *, email: str, display_name: str, role: str
    ) -> tuple[Row, str]:
        password = _new_password()
        user_id = await self._repository.create(
            email=email,
            display_name=display_name,
            role=role,
            password_hash=await hash_password(password),
            actor_id=actor.id,
        )
        if user_id is None:
            raise StaffExistsError
        return await self._get(user_id), password

    async def update(
        self,
        actor: StaffUser,
        user_id: str,
        *,
        display_name: str,
        role: str,
        status: str,
        updated_at: str,
    ) -> Row:
        before = await self._get(user_id)
        # Admins cannot lock themselves out, so an active admin always remains.
        # The repository checks that again for two admins acting at once.
        if user_id == actor.id and (role, status) != (before["role"], before["status"]):
            raise OwnAccountError
        summary = {
            field: {"from": before[field], "to": value}
            for field, value in (("role", role), ("status", status))
            if before[field] != value
        }
        if before["display_name"] != display_name:
            summary["name"] = "changed"  # The name itself is personal data.
        saved = await self._repository.update(
            user_id,
            display_name=display_name,
            role=role,
            status=status,
            seen_updated_at=updated_at,
            summary=summary,
            actor_id=actor.id,
        )
        if not saved:
            raise StaffEditConflictError
        return await self._get(user_id)

    async def reset_password(self, actor: StaffUser, user_id: str) -> tuple[Row, str]:
        account = await self._get(user_id)
        if user_id == actor.id:
            raise OwnAccountError("Change your own password under Account.")
        password = _new_password()
        if not await self._repository.reset_password(
            user_id,
            email=account["email"],
            password_hash=await hash_password(password),
            actor_id=actor.id,
        ):
            raise StaffNotFoundError
        return await self._get(user_id), password

    async def _get(self, user_id: str) -> Row:
        account = await self._repository.get_account(user_id)
        if account is None:
            raise StaffNotFoundError
        return account


def _new_password() -> str:
    return secrets.token_urlsafe(15)
