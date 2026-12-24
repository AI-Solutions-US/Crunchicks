"""Cloudflare Python Worker entry point for the FastAPI application.

Only Cloudflare uses this module; `uvicorn app.main:app` remains the way to run
the API elsewhere. The Worker reaches D1 through its native binding, so it
needs no D1 API token.
"""

from typing import Any

from fastapi import FastAPI
from workers import WorkerEntrypoint, asgi

from app.core.config import Settings
from app.db.d1 import D1Database
from app.main import create_app
from app.storage.media import R2MediaStorage

_app: FastAPI | None = None


def _get_app(env: Any) -> FastAPI:
    """Create the application once per Worker isolate."""

    global _app
    if _app is None:
        database = D1Database.from_binding(env.crunchicks_binding)
        application = create_app(
            settings=Settings(
                _env_file=None,
                ordering_enabled=env.CRUNCHICKS_ORDERING_ENABLED == "true",
            ),
            database=database,
        )
        application.state.database = database
        # Missing until R2 is switched on; see scripts/deploy-cloudflare.sh.
        bucket = getattr(env, "MEDIA", None)
        application.state.media_storage = R2MediaStorage(bucket) if bucket else None
        _app = application
    return _app


class Default(WorkerEntrypoint):
    async def fetch(self, request: Any) -> Any:
        return await asgi.fetch(_get_app(self.env), request, self.env, self.ctx)
