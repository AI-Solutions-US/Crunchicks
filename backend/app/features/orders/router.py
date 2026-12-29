from fastapi import APIRouter, Depends, Query, Request, Response, status

from app.api.errors import ErrorResponse
from app.api.security import client_ip, reject_cross_site
from app.features.customers.dependencies import current_customer, optional_customer
from app.features.customers.models import Customer
from app.features.orders.dependencies import get_order_service
from app.features.orders.schemas import (
    OrderListResponse,
    OrderResponse,
    PlaceOrderRequest,
    QuoteRequest,
    QuoteResponse,
)
from app.features.orders.service import OrderService

ORDERS_PER_PAGE = 20


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


router = APIRouter(
    tags=["orders"], dependencies=[Depends(reject_cross_site), Depends(_no_store)]
)


@router.post(
    "/orders/quote",
    response_model=QuoteResponse,
    summary="Price a bag and list pickup times",
)
async def quote(
    body: QuoteRequest,
    customer: Customer | None = Depends(optional_customer),
    service: OrderService = Depends(get_order_service),
) -> QuoteResponse:
    return await service.quote(body, customer=customer)


@router.post(
    "/orders",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Place a pickup order",
    responses={status.HTTP_409_CONFLICT: {"model": ErrorResponse}},
)
async def place_order(
    body: PlaceOrderRequest,
    request: Request,
    customer: Customer | None = Depends(optional_customer),
    service: OrderService = Depends(get_order_service),
) -> OrderResponse:
    order = await service.place(body, customer=customer, client_ip=client_ip(request))
    return OrderResponse.from_order(order, customer.id if customer else None)


@router.get(
    "/orders/{order_id}",
    response_model=OrderResponse,
    summary="Track an order",
    responses={status.HTTP_404_NOT_FOUND: {"model": ErrorResponse}},
)
async def get_order(
    order_id: str,
    customer: Customer | None = Depends(optional_customer),
    service: OrderService = Depends(get_order_service),
) -> OrderResponse:
    return OrderResponse.from_order(
        await service.get(order_id), customer.id if customer else None
    )


@router.get(
    "/account/orders",
    response_model=OrderListResponse,
    summary="List your orders, newest first",
)
async def list_orders(
    # Unix seconds; D1 rejects integers JavaScript cannot represent.
    before: int | None = Query(default=None, ge=0, le=2**32),
    customer: Customer = Depends(current_customer),
    service: OrderService = Depends(get_order_service),
) -> OrderListResponse:
    orders = await service.list_for_customer(
        customer, before=before, limit=ORDERS_PER_PAGE
    )
    return OrderListResponse(
        items=[OrderResponse.from_order(order, customer.id) for order in orders],
        next_before=orders[-1].created_at if len(orders) == ORDERS_PER_PAGE else None,
    )
