from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import logging

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from app.api.errors import ErrorResponse, register_exception_handlers
from app.api.middleware import RequestContextMiddleware
from app.api.schemas import HealthResponse, ReadinessResponse
from app.api.v1.router import api_router
from app.core.config import Settings
from app.core.logging import configure_logging
from app.core.request_context import REQUEST_ID_HEADER
from app.db.d1 import D1Database
from app.db.dependencies import get_database
from app.db.errors import DatabaseUnavailableError
from app.db.ports import DatabaseConnection
from app.storage.media import LocalMediaStorage, MediaStorage

logger = logging.getLogger(__name__)

APP_VERSION = "0.1.0"
ALLOWED_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
ALLOWED_HEADERS = ["Authorization", "Content-Type", REQUEST_ID_HEADER]


def create_app(
    settings: Settings | None = None,
    database: DatabaseConnection | None = None,
) -> FastAPI:
    app_settings = settings or Settings()
    database_connection = database or _init_database(app_settings)
    configure_logging(app_settings.log_level)

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        try:
            await database_connection.connect()
            application.state.database = database_connection
            yield
        finally:
            await database_connection.close()

    application = FastAPI(
        title="Crunchicks API",
        version=APP_VERSION,
        lifespan=lifespan,
        openapi_tags=[
            {
                "name": "health",
                "description": "Process liveness and dependency readiness checks.",
            },
            {
                "name": "restaurants",
                "description": "Restaurant discovery and public profiles.",
            },
            {
                "name": "menu",
                "description": "Published store menus and product detail.",
            },
            {
                "name": "cms",
                "description": "Staff sign-in and protected CMS operations.",
            },
        ],
    )

    application.state.settings = app_settings
    application.state.media_storage = _init_media_storage(app_settings)
    # Only a Worker can reach the picture service; see worker.py.
    application.state.picture_maker = None

    application.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origins,
        allow_credentials=app_settings.cors_allow_credentials,
        allow_methods=ALLOWED_METHODS,
        allow_headers=ALLOWED_HEADERS,
        expose_headers=[REQUEST_ID_HEADER],
        max_age=600,
    )
    application.add_middleware(RequestContextMiddleware)
    register_exception_handlers(application)
    application.include_router(api_router)

    @application.get(
        "/health",
        tags=["health"],
        response_model=HealthResponse,
        summary="Process liveness",
    )
    async def health() -> HealthResponse:
        return HealthResponse(status="ok")

    @application.get(
        "/ready",
        tags=["health"],
        response_model=ReadinessResponse,
        summary="Dependency readiness",
        responses={
            status.HTTP_503_SERVICE_UNAVAILABLE: {
                "model": ErrorResponse,
                "description": "A required dependency is unavailable.",
            }
        },
    )
    async def ready(
        db: DatabaseConnection = Depends(get_database),
    ) -> ReadinessResponse:
        try:
            await db.ping()
        except DatabaseUnavailableError as exc:
            logger.warning("Readiness check failed: database unavailable")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database unavailable",
            ) from exc
        return ReadinessResponse(status="ready")

    return application


def _init_database(settings: Settings) -> DatabaseConnection:
    """Create the Cloudflare D1 adapter in the configured local/remote mode."""

    return D1Database.from_settings(settings)


def _init_media_storage(settings: Settings) -> MediaStorage | None:
    """Uploaded images go next to the local database file.

    Outside a Worker there is no way to reach the R2 bucket, so with the remote
    database photo uploads are off: files on this computer would be missing for
    everyone else. `worker.py` sets the bucket.
    """

    if settings.d1_mode == "remote":
        return None
    return LocalMediaStorage(settings.d1_local_path.parent / "media")


app = create_app()
