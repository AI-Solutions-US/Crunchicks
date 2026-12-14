from fastapi import Request

from app.db.d1 import D1Database
from app.db.ports import DatabaseConnection


def get_database(request: Request) -> DatabaseConnection:
    """Return the lifecycle-only connection used by health/readiness."""

    return request.app.state.database


def get_d1_database(request: Request) -> D1Database:
    """Return the D1 adapter for feature repositories.

    Tests override feature repository dependencies instead of providing a D1
    adapter, so this is only reached with the real application database.
    """

    database = request.app.state.database
    if not isinstance(database, D1Database):
        raise RuntimeError("Feature repositories require the D1 database adapter.")
    return database
