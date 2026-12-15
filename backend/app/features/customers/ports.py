from __future__ import annotations

from typing import Protocol

from app.features.customers.models import Customer, CustomerCredentials


class CustomerRepository(Protocol):
    async def count_attempts(self, key: str, since: int) -> int: ...

    async def record_attempts(self, keys: list[str], now: int) -> None: ...

    async def create(self, customer: Customer, password_hash: str) -> bool:
        """Store a new account; False when the email is already registered."""
        ...

    async def find_credentials(self, email: str) -> CustomerCredentials | None: ...

    async def create_session(
        self,
        customer_id: str,
        *,
        token_hash: str,
        now: int,
        expires_at: int,
        clear_attempts: str | None,
        purge_attempts_before: int,
    ) -> None: ...

    async def find_session(self, token_hash: str, now: int) -> Customer | None: ...

    async def delete_session(self, token_hash: str) -> None: ...

    async def update_profile(self, customer: Customer) -> None: ...

    async def change_password(
        self, customer_id: str, *, password_hash: str, keep_token_hash: str
    ) -> None: ...
