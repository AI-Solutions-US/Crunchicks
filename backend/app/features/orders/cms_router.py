from fastapi import APIRouter, Depends, Query, Response

from app.features.orders.dependencies import get_order_service
from app.features.orders.schemas import (
    ChangeStatusRequest,
    OrderingSettingsModel,
    RestaurantOrderingResponse,
    StaffOrderListResponse,
    StaffOrderResponse,
)
from app.features.orders.service import OrderService
from app.features.staff.dependencies import current_staff, require_role
from app.features.staff.models import StaffUser

ORDER_LIST_LIMIT = 100


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


router = APIRouter(prefix="/cms", tags=["cms"], dependencies=[Depends(_no_store)])


@router.get(
    "/restaurants/{restaurant_id}/orders",
    response_model=StaffOrderListResponse,
    summary="List a restaurant's open or finished orders",
)
async def list_orders(
    restaurant_id: str,
    active: bool = Query(default=True),
    _: StaffUser = Depends(current_staff),
    service: OrderService = Depends(get_order_service),
) -> StaffOrderListResponse:
    orders = await service.list_for_restaurant(
        restaurant_id, active=active, limit=ORDER_LIST_LIMIT
    )
    return StaffOrderListResponse(
        items=[StaffOrderResponse.from_order(order) for order in orders]
    )


@router.put(
    "/orders/{order_id}/status",
    response_model=StaffOrderResponse,
    summary="Move an order to its next status",
)
async def change_status(
    order_id: str,
    body: ChangeStatusRequest,
    user: StaffUser = Depends(current_staff),
    service: OrderService = Depends(get_order_service),
) -> StaffOrderResponse:
    order = await service.change_status(
        order_id, current=body.current, new=body.status, actor_id=user.id
    )
    return StaffOrderResponse.from_order(order)


@router.get(
    "/restaurants/{restaurant_id}/ordering",
    response_model=RestaurantOrderingResponse,
    summary="Get a restaurant's ordering settings",
)
async def get_ordering(
    restaurant_id: str,
    _: StaffUser = Depends(current_staff),
    service: OrderService = Depends(get_order_service),
) -> RestaurantOrderingResponse:
    restaurant, settings = await service.get_settings(restaurant_id)
    return RestaurantOrderingResponse(
        restaurant_id=restaurant.id,
        restaurant_name=restaurant.name,
        timezone=restaurant.timezone,
        settings=OrderingSettingsModel.from_settings(settings) if settings else None,
    )


@router.put(
    "/restaurants/{restaurant_id}/ordering",
    response_model=RestaurantOrderingResponse,
    summary="Set tax, preparation time, and opening hours",
)
async def save_ordering(
    restaurant_id: str,
    body: OrderingSettingsModel,
    user: StaffUser = Depends(require_role("admin")),
    service: OrderService = Depends(get_order_service),
) -> RestaurantOrderingResponse:
    restaurant = await service.save_settings(
        restaurant_id, body.to_settings(), actor_id=user.id
    )
    return RestaurantOrderingResponse(
        restaurant_id=restaurant.id,
        restaurant_name=restaurant.name,
        timezone=restaurant.timezone,
        settings=body,
    )
