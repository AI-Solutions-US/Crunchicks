from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

LogLevel = Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]
D1Mode = Literal["local", "remote"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="CRUNCHICKS_",
        env_file=".env",
        extra="ignore",
    )

    d1_mode: D1Mode = Field(
        default="local",
        description=(
            "'local' uses a SQLite file with D1-compatible SQL for development "
            "and tests; 'remote' calls the Cloudflare D1 HTTP query API."
        ),
    )
    d1_local_path: Path = Field(
        default=Path(".data/d1-local.sqlite"),
        description="SQLite file used when d1_mode is 'local'.",
    )
    d1_account_id: str | None = Field(
        default=None,
        description="Cloudflare account ID; required when d1_mode is 'remote'.",
    )
    d1_database_id: str | None = Field(
        default=None,
        description="Cloudflare D1 database UUID; required when d1_mode is 'remote'.",
    )
    d1_api_token: SecretStr | None = Field(
        default=None,
        description=(
            "Cloudflare API token with D1 edit permission; required when "
            "d1_mode is 'remote'. Never commit or log it."
        ),
    )
    d1_api_base_url: str = "https://api.cloudflare.com/client/v4"
    d1_timeout_seconds: float = Field(default=10.0, gt=0)

    cors_origins: list[str] = Field(
        default_factory=list,
        description=(
            "Explicit trusted frontend origins. Provide as a JSON array when "
            "set through the environment, for example "
            'CRUNCHICKS_CORS_ORIGINS=["http://localhost:3000"].'
        ),
    )
    cors_allow_credentials: bool = False
    session_cookie_secure: bool = Field(
        default=True,
        description=(
            "Send the CMS session cookie over HTTPS only. Browsers treat "
            "http://localhost as secure, except Safari; disable it only there."
        ),
    )
    ordering_enabled: bool = Field(
        default=False,
        description=(
            "Master switch for placing orders. Keep it off wherever real "
            "customers can reach the site until online payment exists."
        ),
    )
    pictures_per_day: int = Field(
        default=60,
        ge=0,
        description=(
            "How many AI pictures the CMS may ask for in one day (UTC), all "
            "staff together. Keeps the cost of the picture service bounded."
        ),
    )
    log_level: LogLevel = "INFO"

    @field_validator("cors_origins")
    @classmethod
    def _normalize_cors_origins(cls, origins: list[str]) -> list[str]:
        normalized: list[str] = []
        for origin in origins:
            value = origin.strip().rstrip("/")
            if not value:
                raise ValueError("CORS origins must be non-empty")
            if value not in normalized:
                normalized.append(value)
        return normalized

    @model_validator(mode="after")
    def _reject_wildcard_origin_with_credentials(self) -> "Settings":
        if self.cors_allow_credentials and "*" in self.cors_origins:
            raise ValueError(
                "Wildcard CORS origins cannot be combined with credentials"
            )
        return self

    @model_validator(mode="after")
    def _require_remote_d1_credentials(self) -> "Settings":
        if self.d1_mode != "remote":
            return self
        missing = [
            name
            for name, value in (
                ("CRUNCHICKS_D1_ACCOUNT_ID", self.d1_account_id),
                ("CRUNCHICKS_D1_DATABASE_ID", self.d1_database_id),
                (
                    "CRUNCHICKS_D1_API_TOKEN",
                    self.d1_api_token.get_secret_value()
                    if self.d1_api_token
                    else None,
                ),
            )
            if not value
        ]
        if missing:
            raise ValueError(
                "Remote D1 mode requires " + ", ".join(missing)
            )
        return self
