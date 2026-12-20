from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.core.types import Identifier


class AddressRecord(BaseModel):
    """Flexible address shape accepted by the restaurants validator."""

    model_config = ConfigDict(extra="allow", populate_by_name=True)

    address_line: str | None = Field(default=None, alias="addressLine")
    city: str | None = None
    state: str | None = None
    postal_code: str | None = Field(default=None, alias="postalCode")
    country: str | None = None


class LocationRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")

    latitude: float | None = None
    longitude: float | None = None


class RestaurantRecord(BaseModel):
    """Provider-neutral restaurant document used by the restaurant service."""

    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    id: Identifier
    name: str
    status: str
    address: AddressRecord = Field(default_factory=AddressRecord)
    timezone: str = "UTC"
    location: LocationRecord | None = None
    hours: list[Any] = Field(default_factory=list)
    # From `restaurant_ordering.hours_json`; None when ordering is not set up.
    ordering_hours: list[Any] | None = None
    service_modes: list[str] = Field(default_factory=list, alias="serviceModes")
    external_refs: dict[str, Any] = Field(default_factory=dict, alias="externalRefs")
    created_at: datetime | None = Field(default=None, alias="createdAt")
    updated_at: datetime | None = Field(default=None, alias="updatedAt")


@dataclass(frozen=True)
class RestaurantPage:
    items: list[RestaurantRecord]
    total: int
