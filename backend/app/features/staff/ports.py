from __future__ import annotations

from typing import Protocol

from app.features.staff.models import StaffCredentials, StaffUser


class StaffRepository(Protocol):
    async def find_credentials(self, email: str) -> StaffCredentials | None: ...

    async def count_failures(self, key: str, since: int) -> int: ...

    async def record_failure(self, keys: list[str], now: int) -> None: ...

    async def create_session(
        self,
        user: StaffUser,
        *,
        token_hash: str,
        now: int,
        expires_at: int,
        clear_failures: str,
        purge_failures_before: int,
    ) -> None: ...

    async def find_session(self, token_hash: str, now: int) -> StaffUser | None: ...

    async def delete_session(self, token_hash: str) -> None: ...

    async def change_password(
        self, user: StaffUser, *, password_hash: str, keep_token_hash: str
    ) -> None: ...
