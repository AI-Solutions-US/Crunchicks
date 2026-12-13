from pydantic import BaseModel, ConfigDict, Field


class RestaurantSummary(BaseModel):
    """Public restaurant shape used by discovery and profile endpoints."""

    model_config = ConfigDict(populate_by_name=True)

    id: str
    name: str
    address_line: str = Field(serialization_alias="addressLine")
    city: str
    state: str
    postal_code: str = Field(serialization_alias="postalCode")
    latitude: float | None
    longitude: float | None
    status: str
    order_ahead_hours: str = Field(serialization_alias="orderAheadHours")
    distance_miles: float | None = Field(
        default=None,
        serialization_alias="distanceMiles",
    )
    fulfillment: list[str]
    health_rating_url: str | None = Field(
        default=None,
        serialization_alias="healthRatingUrl",
    )


class RestaurantListResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    items: list[RestaurantSummary]
    total: int
