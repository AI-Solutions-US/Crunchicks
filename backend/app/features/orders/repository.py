from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
import json
import uuid

from app.core.audit import audit_statement
from app.db.d1 import D1Database, Row, Statement
from app.features.orders.models import (
    ACTIVE_STATUSES,
    OpeningHours,
    Order,
    OrderEvent,
    OrderingSettings,
    OrderItem,
    OrderStatus,
)

from app.features.rewards.points import EarningOffer, earn_statements, points_for_new_order


class D1OrderRepository:
    """Cloudflare D1 adapter for ordering settings and orders."""

    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def get_settings(self, restaurant_id: str) -> OrderingSettings | None:
        row = await self._database.fetch_one(
            "SELECT * FROM restaurant_ordering WHERE restaurant_id = ?", restaurant_id
        )
        if row is None:
            return None
        return OrderingSettings(
            accepts_orders=bool(row["accepts_orders"]),
            tax_rate_percent=Decimal(row["tax_rate_percent"]),
            prep_minutes=int(row["prep_minutes"]),
            hours=[OpeningHours(**period) for period in json.loads(row["hours_json"])],
        )

    async def save_settings(
        self, restaurant_id: str, settings: OrderingSettings, *, actor_id: str
    ) -> None:
        await self._database.run_batch(
            [
                Statement(
                    "INSERT INTO restaurant_ordering (restaurant_id, accepts_orders, "
                    "tax_rate_percent, prep_minutes, hours_json, updated_at) "
                    "VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (restaurant_id) DO UPDATE SET "
                    "accepts_orders = excluded.accepts_orders, "
                    "tax_rate_percent = excluded.tax_rate_percent, "
                    "prep_minutes = excluded.prep_minutes, "
                    "hours_json = excluded.hours_json, updated_at = excluded.updated_at",
                    (
                        restaurant_id,
                        int(settings.accepts_orders),
                        f"{settings.tax_rate_percent:f}",
                        settings.prep_minutes,
                        json.dumps([vars(period) for period in settings.hours]),
                        datetime.now(timezone.utc).isoformat(),
                    ),
                ),
                audit_statement(
                    "restaurant.ordering_changed",
                    actor_id=actor_id,
                    resource_type="restaurant",
                    resource_id=restaurant_id,
                    summary={
                        "acceptsOrders": settings.accepts_orders,
                        "taxRatePercent": str(settings.tax_rate_percent),
                        "prepMinutes": settings.prep_minutes,
                    },
                ),
            ]
        )

    async def count_recent(self, throttle_key: str, since: int) -> int:
        # Shares the account throttle table, which sign-ins already purge.
        row = await self._database.fetch_one(
            "SELECT COUNT(*) AS total FROM customer_auth_attempts "
            "WHERE throttle_key = ? AND attempted_at > ?",
            throttle_key,
            since,
        )
        return int(row["total"]) if row else 0

    async def create(
        self,
        order: Order,
        *,
        idempotency_key: str,
        throttle_key: str,
        offer: EarningOffer | None,
    ) -> None:
        values = {
            "id": order.id,
            "number": order.number,
            "idempotency_key": idempotency_key,
            "customer_id": order.customer_id,
            "restaurant_id": order.restaurant_id,
            "restaurant_json": _json(order.restaurant),
            "fulfillment_mode": "pickup",
            "status": order.status,
            "contact_name": order.contact_name,
            "contact_phone": order.contact_phone,
            "ready_at": order.ready_at,
            "is_asap": int(order.is_asap),
            "include_utensils": int(order.include_utensils),
            "items_json": _json(
                [
                    {
                        **vars(item),
                        "unit_price": str(item.unit_price),
                        "line_total": str(item.line_total),
                    }
                    for item in order.items
                ]
            ),
            "currency": order.currency,
            "subtotal": str(order.subtotal),
            "tax_rate_percent": f"{order.tax_rate_percent:f}",
            "tax": str(order.tax),
            "total": str(order.total),
            "created_at": order.created_at,
            "updated_at": order.created_at,
        }
        reward_points = points_for_new_order(order.customer_id, offer)
        # With a repeated key the order is not inserted, so neither is the event.
        stored = "WHERE EXISTS (SELECT 1 FROM orders WHERE id = ?)"
        await self._database.run_batch(
            [
                Statement(
                    f"INSERT INTO orders ({', '.join(values)}, reward_points) "
                    f"VALUES ({', '.join('?' for _ in values)}, {reward_points.sql}) "
                    "ON CONFLICT (idempotency_key) DO NOTHING",
                    (*values.values(), *reward_points.params),
                ),
                Statement(
                    "INSERT INTO order_events "
                    "(id, order_id, status, occurred_at, actor_type, actor_id) "
                    f"SELECT ?, ?, ?, ?, 'customer', ? {stored}",
                    (
                        uuid.uuid4().hex,
                        order.id,
                        order.status,
                        order.created_at,
                        order.customer_id,
                        order.id,
                    ),
                ),
                Statement(
                    "INSERT INTO customer_auth_attempts (throttle_key, attempted_at) "
                    f"SELECT ?, ? {stored}",
                    (throttle_key, order.created_at, order.id),
                ),
            ]
        )

    async def find_by_key(self, idempotency_key: str) -> Order | None:
        row = await self._database.fetch_one(
            "SELECT * FROM orders WHERE idempotency_key = ?", idempotency_key
        )
        return _to_order(row) if row is not None else None

    async def get(self, order_id: str) -> Order | None:
        row = await self._database.fetch_one(
            "SELECT * FROM orders WHERE id = ?", order_id
        )
        if row is None:
            return None
        events = await self._database.fetch_all(
            "SELECT status, occurred_at FROM order_events WHERE order_id = ? "
            "ORDER BY occurred_at, rowid",
            order_id,
        )
        return _to_order(row, events)

    async def list_for_customer(
        self, customer_id: str, *, before: int | None, limit: int
    ) -> list[Order]:
        rows = await self._database.fetch_all(
            "SELECT * FROM orders WHERE customer_id = ? "
            "AND (? IS NULL OR created_at < ?) "
            "ORDER BY created_at DESC, id LIMIT ?",
            customer_id,
            before,
            before,
            limit,
        )
        return [_to_order(row) for row in rows]

    async def list_for_restaurant(
        self, restaurant_id: str, *, active: bool, limit: int
    ) -> list[Order]:
        rows = await self._database.fetch_all(
            "SELECT * FROM orders WHERE restaurant_id = ? AND status IN "
            "(SELECT value FROM json_each(?)) "
            f"ORDER BY ready_at {'ASC' if active else 'DESC'}, id LIMIT ?",
            restaurant_id,
            json.dumps(ACTIVE_STATUSES if active else ("completed", "cancelled")),
            limit,
        )
        return [_to_order(row) for row in rows]

    async def change_status(
        self,
        order_id: str,
        *,
        current: OrderStatus,
        new: OrderStatus,
        now: int,
        actor_id: str,
    ) -> None:
        event_id = uuid.uuid4().hex
        await self._database.run_batch(
            [
                Statement(
                    "INSERT INTO order_events "
                    "(id, order_id, status, occurred_at, actor_type, actor_id) "
                    "SELECT ?, id, ?, ?, 'staff', ? FROM orders "
                    "WHERE id = ? AND status = ?",
                    (event_id, new, now, actor_id, order_id, current),
                ),
                Statement(
                    "UPDATE orders SET status = ?, updated_at = ? "
                    "WHERE id = ? AND status = ?",
                    (new, now, order_id, current),
                ),
                *(
                    earn_statements(order_id, event_id=event_id, now=now)
                    if new == "completed"
                    else []
                ),
            ]
        )


def _json(value: object) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def _to_order(row: Row, events: list[Row] | None = None) -> Order:
    return Order(
        id=row["id"],
        number=row["number"],
        customer_id=row["customer_id"],
        restaurant_id=row["restaurant_id"],
        restaurant=json.loads(row["restaurant_json"]),
        status=row["status"],
        contact_name=row["contact_name"],
        contact_phone=row["contact_phone"],
        ready_at=int(row["ready_at"]),
        is_asap=bool(row["is_asap"]),
        include_utensils=bool(row["include_utensils"]),
        items=[
            OrderItem(
                **{
                    **item,
                    "unit_price": Decimal(item["unit_price"]),
                    "line_total": Decimal(item["line_total"]),
                }
            )
            for item in json.loads(row["items_json"])
        ],
        currency=row["currency"],
        subtotal=Decimal(row["subtotal"]),
        tax_rate_percent=Decimal(row["tax_rate_percent"]),
        tax=Decimal(row["tax"]),
        total=Decimal(row["total"]),
        created_at=int(row["created_at"]),
        reward_points=row["reward_points"],
        events=[OrderEvent(e["status"], int(e["occurred_at"])) for e in events or []],
    )
