from __future__ import annotations

import json
from typing import Any

from app.db.d1 import D1Database, Row, SqlValue
from app.features.restaurants.models import (
    AddressRecord,
    LocationRecord,
    RestaurantPage,
    RestaurantRecord,
)

_SEARCH_COLUMNS = ("name", "address_line", "city", "state", "postal_code")

# Ordering hours, when set, are the hours customers see.
_SELECT = (
    "SELECT restaurants.*, restaurant_ordering.hours_json AS ordering_hours_json "
    "FROM restaurants LEFT JOIN restaurant_ordering "
    "ON restaurant_ordering.restaurant_id = restaurants.id"
)


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


class D1RestaurantRepository:
    """Cloudflare D1 adapter for restaurant discovery and profiles."""

    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def list(
        self,
        *,
        query: str | None,
        mode: str | None,
        limit: int | None,
    ) -> RestaurantPage:
        clauses: list[str] = []
        params: list[SqlValue] = []
        if query and (term := query.strip()):
            pattern = f"%{_escape_like(term)}%"
            clauses.append(
                "("
                + " OR ".join(f"{column} LIKE ? ESCAPE '\\'" for column in _SEARCH_COLUMNS)
                + ")"
            )
            params.extend([pattern] * len(_SEARCH_COLUMNS))
        if mode:
            clauses.append(
                "EXISTS (SELECT 1 FROM json_each(restaurants.service_modes_json) "
                "WHERE json_each.value = ?)"
            )
            params.append(mode)
        where = f" WHERE {' AND '.join(clauses)}" if clauses else ""

        sql = f"{_SELECT}{where} ORDER BY restaurants.name ASC, restaurants.id ASC"
        row_params = list(params)
        if limit is not None:
            sql += " LIMIT ?"
            row_params.append(limit)

        rows = await self._database.fetch_all(sql, *row_params)
        count = await self._database.fetch_one(
            f"SELECT COUNT(*) AS total FROM restaurants{where}", *params
        )
        return RestaurantPage(
            items=[_to_record(row) for row in rows],
            total=int(count["total"]) if count else 0,
        )

    async def get(self, restaurant_id: str) -> RestaurantRecord | None:
        row = await self._database.fetch_one(
            f"{_SELECT} WHERE restaurants.id = ?", restaurant_id
        )
        return _to_record(row) if row is not None else None


def _json(value: Any, default: Any) -> Any:
    if value is None or value == "":
        return default
    return json.loads(value)


def _to_record(row: Row) -> RestaurantRecord:
    latitude = row.get("latitude")
    longitude = row.get("longitude")
    return RestaurantRecord(
        id=row["id"],
        name=row["name"],
        status=row["status"],
        address=AddressRecord(
            address_line=row.get("address_line") or None,
            city=row.get("city") or None,
            state=row.get("state") or None,
            postal_code=row.get("postal_code") or None,
            country=row.get("country") or None,
        ),
        timezone=row.get("timezone") or "UTC",
        location=(
            LocationRecord(latitude=latitude, longitude=longitude)
            if latitude is not None and longitude is not None
            else None
        ),
        hours=_json(row.get("hours_json"), []),
        ordering_hours=_json(row.get("ordering_hours_json"), None),
        service_modes=_json(row.get("service_modes_json"), []),
        external_refs=_json(row.get("external_refs_json"), {}),
        created_at=row.get("created_at"),
        updated_at=row.get("updated_at"),
    )
