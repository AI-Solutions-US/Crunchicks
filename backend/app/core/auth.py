"""Sign-in pieces shared by CMS staff and customer accounts."""

from __future__ import annotations

import hashlib

from app.core.errors import ApplicationError

# Verified when the account does not exist, so both cases take as long.
DUMMY_HASH = f"pbkdf2_sha256$100000${'00' * 16}${'00' * 32}"


class InvalidCredentialsError(ApplicationError):
    status_code = 401
    code = "invalid_credentials"
    message = "The email or password is incorrect."


class TooManyAttemptsError(ApplicationError):
    status_code = 429
    code = "too_many_attempts"
    message = "Too many attempts. Please try again in 15 minutes."

    def __init__(self, retry_after_seconds: int) -> None:
        super().__init__(headers={"Retry-After": str(retry_after_seconds)})


class NotSignedInError(ApplicationError):
    status_code = 401
    code = "unauthorized"
    message = "Please sign in."


def hash_token(token: str) -> str:
    """Only this hash of a session token is stored."""

    return hashlib.sha256(token.encode("utf-8")).hexdigest()
