from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_settings_default_to_local_d1(monkeypatch: pytest.MonkeyPatch) -> None:
    for name in ("CRUNCHICKS_D1_MODE", "CRUNCHICKS_D1_LOCAL_PATH"):
        monkeypatch.delenv(name, raising=False)

    settings = Settings(_env_file=None)

    assert settings.d1_mode == "local"
    assert settings.d1_local_path == Path(".data/d1-local.sqlite")


def test_settings_load_remote_d1_from_prefixed_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("CRUNCHICKS_D1_MODE", "remote")
    monkeypatch.setenv("CRUNCHICKS_D1_ACCOUNT_ID", "acct")
    monkeypatch.setenv("CRUNCHICKS_D1_DATABASE_ID", "db-id")
    monkeypatch.setenv("CRUNCHICKS_D1_API_TOKEN", "super-secret")

    settings = Settings(_env_file=None)

    assert settings.d1_mode == "remote"
    assert settings.d1_api_token is not None
    assert settings.d1_api_token.get_secret_value() == "super-secret"
    assert "super-secret" not in repr(settings)


def test_remote_mode_requires_credentials(monkeypatch: pytest.MonkeyPatch) -> None:
    for name in (
        "CRUNCHICKS_D1_ACCOUNT_ID",
        "CRUNCHICKS_D1_DATABASE_ID",
        "CRUNCHICKS_D1_API_TOKEN",
    ):
        monkeypatch.delenv(name, raising=False)

    with pytest.raises(ValidationError) as error:
        Settings(_env_file=None, d1_mode="remote", d1_database_id="db-id")

    message = str(error.value)
    assert "CRUNCHICKS_D1_ACCOUNT_ID" in message
    assert "CRUNCHICKS_D1_API_TOKEN" in message


def test_settings_reject_unknown_d1_mode() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, d1_mode="mongodb")


def test_settings_reject_non_positive_timeout() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, d1_timeout_seconds=0)


def test_settings_parse_and_normalize_cors_origins_from_json_environment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv(
        "CRUNCHICKS_CORS_ORIGINS",
        '["http://localhost:3000/", "http://localhost:3000", '
        '"http://127.0.0.1:3000"]',
    )

    settings = Settings(_env_file=None)

    assert settings.cors_origins == [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    assert settings.cors_allow_credentials is False
    assert settings.log_level == "INFO"


def test_settings_reject_wildcard_origin_with_credentials() -> None:
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            cors_origins=["*"],
            cors_allow_credentials=True,
        )


def test_settings_reject_unknown_log_level() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, log_level="TRACE")
