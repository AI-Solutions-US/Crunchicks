from typing import Literal

from fastapi import APIRouter, Depends, Query, status

from app.api.errors import ErrorResponse
from app.features.restaurants.dependencies import get_restaurant_service
from app.features.restaurants.schemas import (
    RestaurantListResponse,
    RestaurantSummary,
)
from app.features.restaurants.service import RestaurantService

router = APIRouter(prefix="/restaurants", tags=["restaurants"])


@router.get(
    "",
    response_model=RestaurantListResponse,
    summary="List restaurants",
    responses={
        status.HTTP_400_BAD_REQUEST: {
            "model": ErrorResponse,
            "description": "Only one coordinate was supplied.",
        },
    },
)
async def list_restaurants(
    query: str | None = Query(default=None, max_length=120),
    latitude: float | None = Query(default=None, ge=-90, le=90),
    longitude: float | None = Query(default=None, ge=-180, le=180),
    mode: Literal["pickup", "delivery"] | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=50),
    service: RestaurantService = Depends(get_restaurant_service),
) -> RestaurantListResponse:
    return await service.list_restaurants(
        query=query,
        latitude=latitude,
        longitude=longitude,
        mode=mode,
        limit=limit,
    )


@router.get(
    "/{restaurant_id}",
    response_model=RestaurantSummary,
    summary="Get a restaurant",
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "Restaurant not found.",
        },
    },
)
async def get_restaurant(
    restaurant_id: str,
    service: RestaurantService = Depends(get_restaurant_service),
) -> RestaurantSummary:
    return await service.get_restaurant(restaurant_id)
