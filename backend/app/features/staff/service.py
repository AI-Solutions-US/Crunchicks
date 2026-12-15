from __future__ import annotations

import hashlib
import secrets
import time

from app.core.errors import ApplicationError
from app.features.staff.models import NewSession, StaffUser
from app.features.staff.passwords import hash_password, verify_password
from app.features.staff.ports import StaffRepository

SESSION_SECONDS = 12 * 60 * 60
THROTTLE_SECONDS = 15 * 60
MAX_FAILURES_PER_ACCOUNT_AND_IP = 5
MAX_FAILURES_PER_IP = 20

# Verified when the account does not exist, so both cases take as long.
_DUMMY_HASH = f"pbkdf2_sha256$100000${'00' * 16}${'00' * 32}"


class InvalidCredentialsError(ApplicationError):
    status_code = 401
    code = "invalid_credentials"
    message = "The email or password is incorrect."


class TooManyAttemptsError(ApplicationError):
    status_code = 429
    code = "too_many_attempts"
    message = "Too many failed attempts. Please try again in 15 minutes."

    def __init__(self) -> None:
        super().__init__(headers={"Retry-After": str(THROTTLE_SECONDS)})


class NotSignedInError(ApplicationError):
    status_code = 401
    code = "unauthorized"
    message = "Please sign in."


class StaffService:
    """Sign-in, session, and password workflows for CMS staff."""

    def __init__(self, repository: StaffRepository) -> None:
        self._repository = repository

    async def sign_in(self, email: str, password: str, client_ip: str) -> NewSession:
        email = email.strip().lower()
        now = int(time.time())
        ip_key = f"ip:{client_ip}"
        account_key = f"account:{email}|{client_ip}"
        since = now - THROTTLE_SECONDS
        if (
            await self._repository.count_failures(account_key, since)
            >= MAX_FAILURES_PER_ACCOUNT_AND_IP
            or await self._repository.count_failures(ip_key, since)
            >= MAX_FAILURES_PER_IP
        ):
            raise TooManyAttemptsError

        credentials = await self._repository.find_credentials(email)
        matches = await verify_password(
            password, credentials.password_hash if credentials else _DUMMY_HASH
        )
        if credentials is None or not credentials.active or not matches:
            await self._repository.record_failure([account_key, ip_key], now)
            raise InvalidCredentialsError

        token = secrets.token_urlsafe(32)
        await self._repository.create_session(
            credentials.user,
            token_hash=_hash_token(token),
            now=now,
            expires_at=now + SESSION_SECONDS,
            clear_failures=account_key,
            purge_failures_before=since,
        )
        return NewSession(
            token=token, user=credentials.user, max_age_seconds=SESSION_SECONDS
        )

    async def authenticate(self, token: str | None) -> StaffUser:
        if token:
            user = await self._repository.find_session(
                _hash_token(token), int(time.time())
            )
            if user is not None:
                return user
        raise NotSignedInError

    async def sign_out(self, token: str | None) -> None:
        if token:
            await self._repository.delete_session(_hash_token(token))

    async def change_password(
        self, user: StaffUser, token: str, *, current: str, new: str
    ) -> None:
        """Change the password and end the account's other sessions."""

        credentials = await self._repository.find_credentials(user.email)
        if credentials is None or not await verify_password(
            current, credentials.password_hash
        ):
            raise InvalidCredentialsError("Your current password is incorrect.")
        await self._repository.change_password(
            user,
            password_hash=await hash_password(new),
            keep_token_hash=_hash_token(token),
        )


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
