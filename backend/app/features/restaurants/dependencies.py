from fastapi import Depends, Request

from app.db.dependencies import get_d1_database
from app.features.restaurants.ports import RestaurantRepository
from app.features.restaurants.repository import D1RestaurantRepository
from app.features.restaurants.service import RestaurantService


def get_restaurant_repository(request: Request) -> RestaurantRepository:
    return D1RestaurantRepository(get_d1_database(request))


def get_restaurant_service(
    repository: RestaurantRepository = Depends(get_restaurant_repository),
) -> RestaurantService:
    return RestaurantService(repository)
