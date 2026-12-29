from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import ROUND_HALF_UP, Decimal
import secrets
from zoneinfo import ZoneInfo

from app.core.auth import TooManyAttemptsError
from app.core.errors import ApplicationError
from app.features.customers.models import Customer
from app.features.menu.schemas import ConfigurationCheckRequest
from app.features.menu.service import MenuService, PricedConfiguration
from app.features.orders.models import (
    NEXT_STATUSES,
    Order,
    OrderingSettings,
    OrderItem,
    OrderStatus,
    PickupTimes,
)
from app.features.orders.ports import OrderRepository
from app.features.orders.schedule import pickup_times
from app.features.orders.schemas import (
    OrderingStatus,
    OrderLineInput,
    PlaceOrderRequest,
    QuoteLine,
    QuoteRequest,
    QuoteResponse,
)
from app.features.restaurants.models import RestaurantRecord
from app.features.restaurants.ports import RestaurantRepository
from app.features.restaurants.service import RestaurantNotFoundError
from app.features.rewards.points import PointsService

THROTTLE_SECONDS = 15 * 60
MAX_ORDERS_PER_IP = 10
# Without letters and digits that are easily confused when read aloud.
_NUMBER_ALPHABET = "ACDEFHJKLMNPRTUVWXY34679"


class OrderNotFoundError(ApplicationError):
    status_code = 404
    code = "order_not_found"
    message = "Order not found."


class OrderingUnavailableError(ApplicationError):
    status_code = 409
    code = "ordering_unavailable"
    message = "This restaurant is not taking orders right now."


class BagInvalidError(ApplicationError):
    status_code = 409
    code = "bag_invalid"
    message = "Some items are no longer available. Please review your bag."


class TotalChangedError(ApplicationError):
    status_code = 409
    code = "total_changed"
    message = "Prices have changed. Please review the new total."


class PickupTimeUnavailableError(ApplicationError):
    status_code = 409
    code = "pickup_time_unavailable"
    message = "That pickup time is no longer available. Please choose another."


class InvalidStatusChangeError(ApplicationError):
    status_code = 409
    code = "invalid_status_change"
    message = "The order has already been updated."


@dataclass(frozen=True)
class _Quote:
    restaurant: RestaurantRecord
    settings: OrderingSettings | None
    priced: list[PricedConfiguration]
    line_totals: list[Decimal]
    times: PickupTimes
    ordering: OrderingStatus
    currency: str
    subtotal: Decimal
    tax: Decimal | None
    total: Decimal | None

    @property
    def valid(self) -> bool:
        return not any(line.issues for line in self.priced)


class OrderService:
    """Quotes, order placement, tracking, and status changes."""

    def __init__(
        self,
        repository: OrderRepository,
        restaurants: RestaurantRepository,
        menu: MenuService,
        points: PointsService,
        *,
        ordering_enabled: bool,
    ) -> None:
        self._repository = repository
        self._restaurants = restaurants
        self._menu = menu
        self._points = points
        self._ordering_enabled = ordering_enabled

    async def quote(self, request: QuoteRequest, *, customer: Customer | None) -> QuoteResponse:
        quote = await self._quote(request)
        offer = None
        if self._ordering_enabled and quote.valid:
            offer = await self._points.offer(
                quote.subtotal, ZoneInfo(quote.restaurant.timezone), _now()
            )
        if offer and customer and await self._points.reached_limit(customer.id, offer):
            offer = None
        return QuoteResponse(
            restaurant_id=quote.restaurant.id,
            timezone=quote.restaurant.timezone,
            currency=quote.currency,
            valid=quote.valid,
            lines=[
                QuoteLine(
                    name=priced.product_name,
                    variant_name=priced.variant_name,
                    options=priced.options,
                    quantity=line.quantity,
                    unit_price=(
                        str(priced.unit_price) if priced.unit_price is not None else None
                    ),
                    line_total=None if priced.issues else str(line_total),
                    issues=priced.issues,
                )
                for line, priced, line_total in zip(
                    request.items, quote.priced, quote.line_totals
                )
            ],
            subtotal=str(quote.subtotal),
            tax=str(quote.tax) if quote.tax is not None else None,
            total=str(quote.total) if quote.total is not None else None,
            ordering=quote.ordering,
            reward_points=offer.points if offer else None,
        )

    async def place(
        self, request: PlaceOrderRequest, *, customer: Customer | None, client_ip: str
    ) -> Order:
        """Create the order once per idempotency key, at current prices."""

        existing = await self._repository.find_by_key(request.idempotency_key)
        if existing is not None:
            return existing

        now = int(_now().timestamp())
        throttle_key = f"order:{client_ip}"
        if (
            await self._repository.count_recent(throttle_key, now - THROTTLE_SECONDS)
            >= MAX_ORDERS_PER_IP
        ):
            raise TooManyAttemptsError(THROTTLE_SECONDS)

        quote = await self._quote(request)
        settings = quote.settings
        if (
            settings is None
            or quote.tax is None
            or quote.total is None
            or quote.ordering.state in ("unavailable", "coming_soon")
        ):
            raise OrderingUnavailableError(quote.ordering.message)
        if not quote.valid:
            raise BagInvalidError
        if request.pickup_at is None:
            ready_at = quote.times.asap
        else:
            ready_at = next(
                (slot for slot in quote.times.slots if slot == request.pickup_at), None
            )
        if ready_at is None:
            raise PickupTimeUnavailableError
        if str(quote.total) != request.expected_total:
            raise TotalChangedError

        restaurant = quote.restaurant
        address = restaurant.address
        order = Order(
            id=secrets.token_urlsafe(18),
            number="".join(secrets.choice(_NUMBER_ALPHABET) for _ in range(5)),
            customer_id=customer.id if customer else None,
            restaurant_id=restaurant.id,
            restaurant={
                "name": restaurant.name,
                "address": ", ".join(
                    part
                    for part in (
                        address.address_line,
                        address.city,
                        f"{address.state or ''} {address.postal_code or ''}".strip(),
                    )
                    if part
                ),
                "timezone": restaurant.timezone,
            },
            status="received",
            contact_name=request.contact_name,
            contact_phone=request.contact_phone,
            ready_at=int(ready_at.timestamp()),
            is_asap=request.pickup_at is None,
            include_utensils=request.include_utensils,
            items=[
                OrderItem(
                    product_id=line.product_id,
                    variant_id=line.variant_id,
                    name=priced.product_name or "",
                    variant_name=priced.variant_name,
                    options=priced.options,
                    quantity=line.quantity,
                    unit_price=priced.unit_price or Decimal(0),
                    line_total=line_total,
                )
                for line, priced, line_total in zip(
                    request.items, quote.priced, quote.line_totals
                )
            ],
            currency=quote.currency,
            subtotal=quote.subtotal,
            tax_rate_percent=settings.tax_rate_percent,
            tax=quote.tax,
            total=quote.total,
            created_at=now,
        )
        await self._repository.create(
            order,
            idempotency_key=request.idempotency_key,
            throttle_key=throttle_key,
            offer=(
                await self._points.offer(quote.subtotal, ZoneInfo(restaurant.timezone), _now())
                if customer
                else None
            ),
        )
        # A simultaneous duplicate request may have been the one that was stored.
        stored = await self._repository.find_by_key(request.idempotency_key)
        assert stored is not None
        return stored

    async def get(self, order_id: str) -> Order:
        order = await self._repository.get(order_id)
        if order is None:
            raise OrderNotFoundError
        return order

    async def list_for_customer(
        self, customer: Customer, *, before: int | None, limit: int
    ) -> list[Order]:
        return await self._repository.list_for_customer(
            customer.id, before=before, limit=limit
        )

    async def list_for_restaurant(
        self, restaurant_id: str, *, active: bool, limit: int
    ) -> list[Order]:
        return await self._repository.list_for_restaurant(
            restaurant_id, active=active, limit=limit
        )

    async def change_status(
        self, order_id: str, *, current: OrderStatus, new: OrderStatus, actor_id: str
    ) -> Order:
        if new not in NEXT_STATUSES[current]:
            raise InvalidStatusChangeError("This status change is not possible.")
        customer_id = (await self.get(order_id)).customer_id
        now = int(_now().timestamp())
        if new == "completed" and customer_id is not None:
            # Expired points must go first: completing starts the time again.
            await self._points.balance(customer_id, now)
        await self._repository.change_status(
            order_id,
            current=current,
            new=new,
            now=now,
            actor_id=actor_id,
        )
        order = await self.get(order_id)
        if order.status != new:
            raise InvalidStatusChangeError
        return order

    async def get_settings(
        self, restaurant_id: str
    ) -> tuple[RestaurantRecord, OrderingSettings | None]:
        restaurant = await self._get_restaurant(restaurant_id)
        return restaurant, await self._repository.get_settings(restaurant_id)

    async def save_settings(
        self, restaurant_id: str, settings: OrderingSettings, *, actor_id: str
    ) -> RestaurantRecord:
        restaurant = await self._get_restaurant(restaurant_id)
        await self._repository.save_settings(restaurant_id, settings, actor_id=actor_id)
        return restaurant

    async def _get_restaurant(self, restaurant_id: str) -> RestaurantRecord:
        restaurant = await self._restaurants.get(restaurant_id)
        if restaurant is None:
            raise RestaurantNotFoundError
        return restaurant

    async def _quote(self, request: QuoteRequest) -> _Quote:
        restaurant = await self._get_restaurant(request.restaurant_id)
        settings = await self._repository.get_settings(restaurant.id)
        priced = await self._menu.price_configurations(
            restaurant.id, [_configuration(line) for line in request.items]
        )
        line_totals = [
            (item.unit_price or Decimal(0)) * line.quantity
            for line, item in zip(request.items, priced)
        ]
        subtotal = sum(line_totals, Decimal("0.00"))
        tax = (
            (subtotal * settings.tax_rate_percent / 100).quantize(
                Decimal("0.01"), rounding=ROUND_HALF_UP
            )
            if settings is not None
            else None
        )
        times = (
            pickup_times(
                settings.hours,
                ZoneInfo(restaurant.timezone),
                settings.prep_minutes,
                _now(),
            )
            if settings is not None
            else PickupTimes(asap=None, slots=[])
        )
        return _Quote(
            restaurant=restaurant,
            settings=settings,
            priced=priced,
            line_totals=line_totals,
            times=times,
            ordering=self._ordering_status(restaurant, settings, times),
            currency=next((p.currency for p in priced if not p.issues), "USD"),
            subtotal=subtotal,
            tax=tax,
            total=subtotal + tax if tax is not None else None,
        )

    def _ordering_status(
        self,
        restaurant: RestaurantRecord,
        settings: OrderingSettings | None,
        times: PickupTimes,
    ) -> OrderingStatus:
        if not self._ordering_enabled:
            return OrderingStatus(
                state="coming_soon", message="Online ordering is coming soon."
            )
        if (
            settings is None
            or not settings.accepts_orders
            or restaurant.status != "open"
            or "pickup" not in restaurant.service_modes
        ):
            return OrderingStatus(
                state="unavailable", message=OrderingUnavailableError.message
            )
        if not times.asap and not times.slots:
            return OrderingStatus(
                state="closed", message="This restaurant is closed for today."
            )
        return OrderingStatus(
            state="open",
            message="" if times.asap else "This restaurant opens later today.",
            asap_at=times.asap,
            slots=times.slots,
        )


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _configuration(line: OrderLineInput) -> tuple[str, ConfigurationCheckRequest]:
    return line.product_id, ConfigurationCheckRequest(
        variantId=line.variant_id,
        fulfillmentMode="pickup",
        selections=line.selections,
    )
