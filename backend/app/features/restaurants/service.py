from __future__ import annotations

import math
from typing import Any

from app.core.errors import ApplicationError
from app.features.restaurants.hours import format_ordering_hours
from app.features.restaurants.models import RestaurantRecord
from app.features.restaurants.ports import RestaurantRepository
from app.features.restaurants.schemas import (
    RestaurantListResponse,
    RestaurantSummary,
)

MAX_DISTANCE_CANDIDATES = 200
EARTH_RADIUS_MILES = 3958.7613


class RestaurantNotFoundError(ApplicationError):
    status_code = 404
    code = "restaurant_not_found"
    message = "Restaurant not found."


class InvalidCoordinatesError(ApplicationError):
    status_code = 400
    code = "invalid_coordinates"
    message = "Latitude and longitude must be provided together."


class RestaurantService:
    """Application workflow for restaurant discovery and profiles."""

    def __init__(self, repository: RestaurantRepository) -> None:
        self._repository = repository

    async def list_restaurants(
        self,
        *,
        query: str | None,
        latitude: float | None,
        longitude: float | None,
        mode: str | None,
        limit: int,
    ) -> RestaurantListResponse:
        if (latitude is None) != (longitude is None):
            raise InvalidCoordinatesError

        has_coordinates = latitude is not None and longitude is not None
        page = await self._repository.list(
            query=query,
            mode=mode,
            limit=MAX_DISTANCE_CANDIDATES if has_coordinates else limit,
        )

        summaries = [
            self._to_summary(
                record,
                distance_miles=(
                    _distance_miles(latitude, longitude, record)
                    if has_coordinates
                    else None
                ),
            )
            for record in page.items
        ]
        if has_coordinates:
            summaries.sort(
                key=lambda item: (
                    item.distance_miles is None,
                    (
                        item.distance_miles
                        if item.distance_miles is not None
                        else math.inf
                    ),
                    item.name,
                )
            )
            summaries = summaries[:limit]

        return RestaurantListResponse(items=summaries, total=page.total)

    async def get_restaurant(self, restaurant_id: str) -> RestaurantSummary:
        record = await self._repository.get(restaurant_id)
        if record is None:
            raise RestaurantNotFoundError
        return self._to_summary(record)

    def _to_summary(
        self,
        record: RestaurantRecord,
        *,
        distance_miles: float | None = None,
    ) -> RestaurantSummary:
        return RestaurantSummary(
            id=record.id,
            name=record.name,
            address_line=record.address.address_line or "",
            city=record.address.city or "",
            state=record.address.state or "",
            postal_code=record.address.postal_code or "",
            latitude=record.location.latitude if record.location else None,
            longitude=record.location.longitude if record.location else None,
            status=record.status,
            order_ahead_hours=(
                format_ordering_hours(record.ordering_hours or [], record.timezone)
                or _extract_order_ahead_hours(record.hours)
            ),
            distance_miles=(
                round(distance_miles, 2) if distance_miles is not None else None
            ),
            fulfillment=list(dict.fromkeys(record.service_modes)),
        )


def _extract_order_ahead_hours(hours: list[Any]) -> str:
    for entry in hours:
        if isinstance(entry, str) and entry.strip():
            return entry.strip()
        if not isinstance(entry, dict):
            continue
        for key in ("orderAheadHours", "order_ahead_hours", "display", "label"):
            value = entry.get(key)
            if isinstance(value, str) and value.strip():
                return value.strip()
    return ""


def _distance_miles(
    latitude: float | None,
    longitude: float | None,
    record: RestaurantRecord,
) -> float | None:
    if latitude is None or longitude is None:
        return None
    if record.location is None:
        return None
    destination_latitude = record.location.latitude
    destination_longitude = record.location.longitude
    if destination_latitude is None or destination_longitude is None:
        return None

    latitude_radians = math.radians(latitude)
    destination_latitude_radians = math.radians(destination_latitude)
    latitude_delta = math.radians(destination_latitude - latitude)
    longitude_delta = math.radians(destination_longitude - longitude)
    haversine = (
        math.sin(latitude_delta / 2) ** 2
        + math.cos(latitude_radians)
        * math.cos(destination_latitude_radians)
        * math.sin(longitude_delta / 2) ** 2
    )
    return 2 * EARTH_RADIUS_MILES * math.asin(math.sqrt(haversine))
