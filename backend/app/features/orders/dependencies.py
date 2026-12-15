from __future__ import annotations

from fastapi import Depends, Request

from app.db.dependencies import get_d1_database
from app.features.menu.dependencies import get_menu_service
from app.features.menu.service import MenuService
from app.features.orders.repository import D1OrderRepository
from app.features.orders.service import OrderService
from app.features.restaurants.dependencies import get_restaurant_repository
from app.features.restaurants.ports import RestaurantRepository


def get_order_service(
    request: Request,
    restaurants: RestaurantRepository = Depends(get_restaurant_repository),
    menu: MenuService = Depends(get_menu_service),
) -> OrderService:
    return OrderService(
        D1OrderRepository(get_d1_database(request)),
        restaurants,
        menu,
        ordering_enabled=request.app.state.settings.ordering_enabled,
    )
