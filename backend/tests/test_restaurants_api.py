import asyncio
from datetime import datetime, timezone

from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings
from app.features.restaurants.dependencies import get_restaurant_service
from app.features.restaurants.hours import format_ordering_hours
from app.features.restaurants.models import (
    AddressRecord,
    LocationRecord,
    RestaurantPage,
    RestaurantRecord,
)
from app.features.restaurants.service import (
    InvalidCoordinatesError,
    RestaurantNotFoundError,
    RestaurantService,
)
from app.main import create_app


class FakeDatabase:
    async def connect(self) -> None:
        return None

    async def ping(self) -> None:
        return None

    async def close(self) -> None:
        return None


class FakeRestaurantRepository:
    def __init__(self, records: list[RestaurantRecord]) -> None:
        self.records = records

    async def list(
        self,
        *,
        query: str | None,
        mode: str | None,
        limit: int | None,
    ) -> RestaurantPage:
        records = self.records
        if query:
            term = query.casefold()
            records = [
                record
                for record in records
                if term in record.name.casefold()
                or term in (record.address.city or "").casefold()
            ]
        if mode:
            records = [
                record for record in records if mode in record.service_modes
            ]
        records = sorted(records, key=lambda record: record.name)
        total = len(records)
        if limit is not None:
            records = records[:limit]
        return RestaurantPage(items=records, total=total)

    async def get(self, restaurant_id: str) -> RestaurantRecord | None:
        return next(
            (record for record in self.records if record.id == restaurant_id),
            None,
        )


def _record(
    restaurant_id: str,
    name: str,
    *,
    latitude: float,
    longitude: float,
    city: str = "New York",
    order_ahead: str = "10:30 AM - 11:00 PM EST",
    service_modes: list[str] | None = None,
) -> RestaurantRecord:
    return RestaurantRecord(
        id=restaurant_id,
        name=name,
        status="closed",
        address=AddressRecord(
            address_line="1 Test St",
            city=city,
            state="NY",
            postal_code="10001",
        ),
        timezone="America/New_York",
        location=LocationRecord(latitude=latitude, longitude=longitude),
        hours=[{"display": order_ahead}],
        service_modes=service_modes or ["pickup", "delivery"],
    )


def _service() -> RestaurantService:
    return RestaurantService(
        FakeRestaurantRepository(
            [
                _record(
                    "7th-ave",
                    "Crunchicks 7th Ave",
                    latitude=40.7506,
                    longitude=-73.9897,
                ),
                _record(
                    "astoria",
                    "Crunchicks Broadway Astoria",
                    latitude=40.7644,
                    longitude=-73.9293,
                    city="Astoria",
                    service_modes=["pickup"],
                ),
            ]
        )
    )


def _app(service: RestaurantService | None = None):
    app = create_app(
        settings=Settings(_env_file=None),
        database=FakeDatabase(),
    )
    app.dependency_overrides[get_restaurant_service] = (
        lambda: service or _service()
    )
    return app


def test_service_sorts_restaurants_by_distance_when_coordinates_are_supplied() -> None:
    response = asyncio.run(
        _service().list_restaurants(
            query=None,
            latitude=40.7484,
            longitude=-73.9857,
            mode=None,
            limit=20,
        )
    )

    assert [item.id for item in response.items] == ["7th-ave", "astoria"]
    assert response.items[0].distance_miles is not None
    assert response.items[0].distance_miles < response.items[1].distance_miles


def test_service_rejects_partial_coordinates() -> None:
    with pytest.raises(InvalidCoordinatesError):
        asyncio.run(
            _service().list_restaurants(
                query=None,
                latitude=40.7484,
                longitude=None,
                mode=None,
                limit=20,
            )
        )


def test_service_raises_not_found_for_unknown_restaurant() -> None:
    with pytest.raises(RestaurantNotFoundError):
        asyncio.run(_service().get_restaurant("missing"))


def test_restaurant_routes_return_camel_case_contract() -> None:
    app = _app()

    with TestClient(app) as client:
        list_response = client.get(
            "/api/v1/restaurants",
            params={
                "latitude": 40.7484,
                "longitude": -73.9857,
                "mode": "pickup",
                "limit": 1,
            },
        )
        detail_response = client.get("/api/v1/restaurants/7th-ave")

    assert list_response.status_code == 200
    listed = list_response.json()
    assert listed["total"] == 2
    assert len(listed["items"]) == 1
    assert listed["items"][0]["id"] == "7th-ave"
    assert listed["items"][0]["addressLine"] == "1 Test St"
    assert listed["items"][0]["postalCode"] == "10001"
    assert listed["items"][0]["orderAheadHours"] == "10:30 AM - 11:00 PM EST"
    assert listed["items"][0]["fulfillment"] == ["pickup", "delivery"]
    assert "distanceMiles" in listed["items"][0]

    assert detail_response.status_code == 200
    detail = detail_response.json()
    assert detail["id"] == "7th-ave"
    assert detail["name"] == "Crunchicks 7th Ave"
    assert "addressLine" in detail


def test_restaurant_not_found_uses_shared_error_envelope() -> None:
    app = _app()

    with TestClient(app) as client:
        response = client.get("/api/v1/restaurants/missing")

    assert response.status_code == 404
    body = response.json()
    assert body["error"]["code"] == "restaurant_not_found"
    assert body["error"]["message"] == "Restaurant not found."
    assert body["error"]["requestId"] == response.headers["X-Request-ID"]


def test_partial_coordinates_use_shared_error_envelope() -> None:
    app = _app()

    with TestClient(app) as client:
        response = client.get("/api/v1/restaurants?latitude=40.7")

    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "invalid_coordinates"
    assert body["error"]["message"] == (
        "Latitude and longitude must be provided together."
    )


def test_openapi_exposes_restaurant_routes() -> None:
    app = _app()

    with TestClient(app) as client:
        schema = client.get("/openapi.json").json()

    assert "/api/v1/restaurants" in schema["paths"]
    assert "/api/v1/restaurants/{restaurant_id}" in schema["paths"]


# --- Opening-hours text from ordering hours --------------------------------

WINTER = datetime(2026, 12, 15, 17, 0, tzinfo=timezone.utc)
SUMMER = datetime(2026, 7, 15, 16, 0, tzinfo=timezone.utc)


def _week(open_: str = "10:30", close: str = "23:00", days=range(7)):
    return [{"day": day, "open": open_, "close": close} for day in days]


def test_same_hours_every_day_read_as_one_span() -> None:
    text = format_ordering_hours(_week(), "America/New_York", now=WINTER)
    assert text == "10:30 AM - 11:00 PM EST"
    assert format_ordering_hours(_week(), "America/New_York", now=SUMMER).endswith("EDT")


def test_days_with_different_hours_are_grouped() -> None:
    hours = _week(days=range(5)) + _week("11:00", "04:00", days=(5,))
    text = format_ordering_hours(hours, "America/New_York", now=WINTER)
    # Sunday is closed and therefore left out.
    assert text == "Mon–Fri 10:30 AM - 11:00 PM, Sat 11:00 AM - 4:00 AM EST"


def test_midnight_noon_and_unusable_input() -> None:
    hours = [{"day": 2, "open": "00:00", "close": "12:00"}]
    assert format_ordering_hours(hours, "UTC", now=WINTER) == "Wed 12:00 AM - 12:00 PM UTC"
    assert format_ordering_hours([], "America/New_York") == ""
    assert format_ordering_hours([{"day": 9, "open": "1", "close": "2"}], "UTC") == ""
    assert format_ordering_hours(_week(), "Not/AZone", now=WINTER) == "10:30 AM - 11:00 PM"
