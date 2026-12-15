from __future__ import annotations

from dataclasses import replace
import secrets
import time
import uuid

from app.core.auth import (
    DUMMY_HASH,
    InvalidCredentialsError,
    NotSignedInError,
    TooManyAttemptsError,
    hash_token,
)
from app.core.errors import ApplicationError
from app.core.passwords import hash_password, verify_password
from app.features.customers.models import Customer, CustomerSession
from app.features.customers.ports import CustomerRepository

SESSION_SECONDS = 30 * 24 * 60 * 60
THROTTLE_SECONDS = 15 * 60
MAX_FAILURES_PER_ACCOUNT_AND_IP = 5
MAX_FAILURES_PER_IP = 20
MAX_REGISTRATIONS_PER_IP = 10


class EmailTakenError(ApplicationError):
    status_code = 409
    code = "email_taken"
    message = "An account with this email already exists. Log in instead."


class CustomerService:
    """Registration, sign-in, session, and profile workflows for customers."""

    def __init__(self, repository: CustomerRepository) -> None:
        self._repository = repository

    async def register(
        self,
        *,
        email: str,
        password: str,
        first_name: str,
        last_name: str,
        phone: str | None,
        client_ip: str,
    ) -> CustomerSession:
        now = int(time.time())
        key = f"register:{client_ip}"
        await self._check_limit(key, MAX_REGISTRATIONS_PER_IP, now)
        await self._repository.record_attempts([key], now)

        customer = Customer(
            id=uuid.uuid4().hex,
            email=email,
            first_name=first_name,
            last_name=last_name,
            phone=phone,
        )
        if not await self._repository.create(customer, await hash_password(password)):
            raise EmailTakenError
        return await self._start_session(customer, now, clear_attempts=None)

    async def sign_in(
        self, email: str, password: str, client_ip: str
    ) -> CustomerSession:
        now = int(time.time())
        ip_key = f"ip:{client_ip}"
        account_key = f"account:{email}|{client_ip}"
        await self._check_limit(account_key, MAX_FAILURES_PER_ACCOUNT_AND_IP, now)
        await self._check_limit(ip_key, MAX_FAILURES_PER_IP, now)

        credentials = await self._repository.find_credentials(email)
        matches = await verify_password(
            password, credentials.password_hash if credentials else DUMMY_HASH
        )
        if credentials is None or not credentials.active or not matches:
            await self._repository.record_attempts([account_key, ip_key], now)
            raise InvalidCredentialsError
        return await self._start_session(
            credentials.customer, now, clear_attempts=account_key
        )

    async def authenticate(self, token: str | None) -> Customer:
        if token:
            customer = await self._repository.find_session(
                hash_token(token), int(time.time())
            )
            if customer is not None:
                return customer
        raise NotSignedInError

    async def sign_out(self, token: str | None) -> None:
        if token:
            await self._repository.delete_session(hash_token(token))

    async def update_profile(
        self, customer: Customer, *, first_name: str, last_name: str, phone: str | None
    ) -> Customer:
        updated = replace(
            customer, first_name=first_name, last_name=last_name, phone=phone
        )
        await self._repository.update_profile(updated)
        return updated

    async def change_password(
        self, customer: Customer, token: str, *, current: str, new: str
    ) -> None:
        """Change the password and end the account's other sessions."""

        credentials = await self._repository.find_credentials(customer.email)
        if credentials is None or not await verify_password(
            current, credentials.password_hash
        ):
            raise InvalidCredentialsError("Your current password is incorrect.")
        await self._repository.change_password(
            customer.id,
            password_hash=await hash_password(new),
            keep_token_hash=hash_token(token),
        )

    async def _check_limit(self, key: str, limit: int, now: int) -> None:
        if await self._repository.count_attempts(key, now - THROTTLE_SECONDS) >= limit:
            raise TooManyAttemptsError(THROTTLE_SECONDS)

    async def _start_session(
        self, customer: Customer, now: int, *, clear_attempts: str | None
    ) -> CustomerSession:
        token = secrets.token_urlsafe(32)
        await self._repository.create_session(
            customer.id,
            token_hash=hash_token(token),
            now=now,
            expires_at=now + SESSION_SECONDS,
            clear_attempts=clear_attempts,
            purge_attempts_before=now - THROTTLE_SECONDS,
        )
        return CustomerSession(
            token=token, customer=customer, max_age_seconds=SESSION_SECONDS
        )
