"""Points of customers: earning, expiry, history, and changes by staff."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import uuid
from zoneinfo import ZoneInfo

from app.core.audit import audit_statement
from app.core.errors import ApplicationError
from app.db.d1 import D1Database, Statement
from app.features.catalog_admin.service import EditConflictError, InvalidEditError
from app.features.rewards.models import Program
from app.features.rewards.repository import D1RewardsRepository

DAY = 24 * 60 * 60


class CustomerNotFoundError(ApplicationError):
    status_code = 404
    code = "customer_not_found"
    message = "No customer has this email address."


@dataclass(frozen=True)
class EarningOffer:
    """What an order earns, unless the customer reached the daily limit."""

    points: int
    orders_per_day: int
    day_start: int
    day_end: int


@dataclass(frozen=True)
class Account:
    balance: int
    last_activity_at: int


@dataclass(frozen=True)
class Balance:
    enabled: bool
    points: int
    # None without points, and while the program is off.
    expires_at: int | None


@dataclass(frozen=True)
class Entry:
    seq: int
    kind: str
    points: int
    created_at: int
    order_id: str | None
    order_number: str | None
    # For staff only.
    reason: str | None
    staff_name: str | None


@dataclass(frozen=True)
class CustomerPoints:
    customer_id: str
    name: str
    email: str
    balance: Balance
    entries: list[Entry]


def offer_for(
    program: Program, subtotal: Decimal, zone: ZoneInfo, now: datetime
) -> EarningOffer | None:
    """Whole points for the price before tax, rounded down."""

    settings = program.settings
    points = int(subtotal * settings.points_per_dollar)
    if not settings.enabled or points < 1:
        return None
    start = now.astimezone(zone).replace(hour=0, minute=0, second=0, microsecond=0)
    return EarningOffer(
        points,
        settings.earning_orders_per_day,
        int(start.timestamp()),
        # The next midnight on the clock, also when the clocks change.
        int((start + timedelta(days=1)).timestamp()),
    )


def expiry_of(account: Account, program: Program) -> int | None:
    if not program.settings.enabled or account.balance == 0:
        return None
    return max(
        account.last_activity_at + program.settings.expiry_days * DAY, program.expiry_not_before
    )


# Placed today and not cancelled. Parameters: customer, start, end.
_EARNING_ORDERS = (
    "SELECT COUNT(*) FROM orders WHERE customer_id = ? AND reward_points IS NOT NULL "
    "AND status <> 'cancelled' AND created_at >= ? AND created_at < ?"
)


def points_for_new_order(customer_id: str | None, offer: EarningOffer | None) -> Statement:
    """The value of `orders.reward_points`. Counting inside the insert keeps two
    orders placed at once within the daily limit."""

    if customer_id is None or offer is None:
        return Statement("NULL")
    return Statement(
        f"CASE WHEN ({_EARNING_ORDERS}) < ? THEN ? END",
        (customer_id, offer.day_start, offer.day_end, offer.orders_per_day, offer.points),
    )


def earn_statements(order_id: str, *, event_id: str, now: int) -> list[Statement]:
    """For the batch that completes an order. `event_id` is written only when
    the order really changes, so a repeated request adds nothing."""

    done = (
        "FROM orders WHERE id = ? AND customer_id IS NOT NULL "
        "AND EXISTS (SELECT 1 FROM order_events WHERE id = ?)"
    )
    return [
        Statement(
            "INSERT INTO reward_ledger_entries (customer_id, kind, points, order_id, created_at) "
            f"SELECT customer_id, 'earned', reward_points, id, ? {done} "
            "AND reward_points IS NOT NULL",
            (now, order_id, event_id),
        ),
        # An order that earns nothing also keeps older points alive.
        Statement(
            "INSERT INTO reward_accounts (customer_id, balance, last_activity_at) "
            f"SELECT customer_id, COALESCE(reward_points, 0), ? {done} "
            "ON CONFLICT (customer_id) DO UPDATE SET balance = balance + excluded.balance, "
            "last_activity_at = excluded.last_activity_at",
            (now, order_id, event_id),
        ),
    ]


class D1PointsRepository:
    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def account(self, customer_id: str) -> Account:
        row = await self._database.fetch_one(
            "SELECT balance, last_activity_at FROM reward_accounts WHERE customer_id = ?",
            customer_id,
        )
        return Account(row["balance"], row["last_activity_at"]) if row else Account(0, 0)

    async def earning_orders(self, customer_id: str, offer: EarningOffer) -> int:
        row = await self._database.fetch_one(
            f"SELECT ({_EARNING_ORDERS}) AS total", customer_id, offer.day_start, offer.day_end
        )
        return row["total"] if row else 0

    async def expire(self, customer_id: str, account: Account, expired_at: int) -> None:
        """Only while the account is still as it was read."""

        same = (customer_id, account.balance, account.last_activity_at)
        unchanged = "WHERE customer_id = ? AND balance = ? AND last_activity_at = ?"
        await self._database.run_batch(
            [
                Statement(
                    "INSERT INTO reward_ledger_entries (customer_id, kind, points, created_at) "
                    f"SELECT customer_id, 'expired', -balance, ? FROM reward_accounts {unchanged}",
                    (expired_at, *same),
                ),
                Statement(f"UPDATE reward_accounts SET balance = 0 {unchanged}", same),
            ]
        )

    async def entries(self, customer_id: str, *, before: int | None, limit: int) -> list[Entry]:
        """Newest first."""

        rows = await self._database.fetch_all(
            "SELECT entry.*, orders.number AS order_number, staff_users.display_name AS staff_name "
            "FROM reward_ledger_entries AS entry "
            "LEFT JOIN orders ON orders.id = entry.order_id "
            "LEFT JOIN staff_users ON staff_users.id = entry.actor_id "
            "WHERE entry.customer_id = ? AND (? IS NULL OR seq < ?) ORDER BY seq DESC LIMIT ?",
            customer_id,
            before,
            before,
            limit,
        )
        return [
            Entry(
                row["seq"],
                row["kind"],
                row["points"],
                row["created_at"],
                row["order_id"],
                row["order_number"],
                row["reason"],
                row["staff_name"],
            )
            for row in rows
        ]

    async def customer(self, *, column: str, value: str) -> tuple[str, str, str] | None:
        assert column in ("id", "email")
        row = await self._database.fetch_one(
            f"SELECT id, first_name, last_name, email FROM customers WHERE {column} = ?", value
        )
        return (row["id"], f"{row['first_name']} {row['last_name']}", row["email"]) if row else None

    async def adjust(
        self,
        customer_id: str,
        points: int,
        reason: str,
        *,
        expected_balance: int,
        now: int,
        actor_id: str,
    ) -> bool:
        """False when the balance is no longer `expected_balance`."""

        event_id = uuid.uuid4().hex
        await self._database.run_batch(
            [
                Statement(
                    "INSERT INTO reward_ledger_entries "
                    "(customer_id, kind, points, reason, actor_id, created_at) "
                    "SELECT ?, 'adjusted', ?, ?, ?, ? WHERE COALESCE("
                    "(SELECT balance FROM reward_accounts WHERE customer_id = ?), 0) = ?",
                    (customer_id, points, reason, actor_id, now, customer_id, expected_balance),
                ),
                # The reason is free text, so it stays out of the audit trail.
                audit_statement(
                    "reward_points.adjusted",
                    actor_id=actor_id,
                    resource_type="customer",
                    resource_id=customer_id,
                    subject_customer_id=customer_id,
                    summary={"points": points},
                    event_id=event_id,
                    condition=Statement("changes() = 1"),
                ),
                Statement(
                    "INSERT INTO reward_accounts (customer_id, balance, last_activity_at) "
                    "SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM audit_events WHERE id = ?) "
                    "ON CONFLICT (customer_id) DO UPDATE SET balance = excluded.balance, "
                    "last_activity_at = CASE WHEN excluded.balance > balance "
                    "THEN excluded.last_activity_at ELSE last_activity_at END",
                    (customer_id, expected_balance + points, now, event_id),
                ),
            ]
        )
        return (
            await self._database.fetch_one(
                "SELECT 1 AS saved FROM audit_events WHERE id = ?", event_id
            )
            is not None
        )


class PointsService:
    def __init__(self, repository: D1PointsRepository, rewards: D1RewardsRepository) -> None:
        self._repository = repository
        self._rewards = rewards

    async def offer(self, subtotal: Decimal, zone: ZoneInfo, now: datetime) -> EarningOffer | None:
        return offer_for(await self._rewards.program(), subtotal, zone, now)

    async def reached_limit(self, customer_id: str, offer: EarningOffer) -> bool:
        return await self._repository.earning_orders(customer_id, offer) >= offer.orders_per_day

    async def balance(self, customer_id: str, now: int | None = None) -> Balance:
        """The current balance. Points past their expiry are taken off first."""

        now = now if now is not None else _now()
        program = await self._rewards.program()
        account = await self._repository.account(customer_id)
        expires_at = expiry_of(account, program)
        if expires_at is not None and expires_at <= now:
            await self._repository.expire(customer_id, account, expires_at)
            account = await self._repository.account(customer_id)
            expires_at = expiry_of(account, program)
        return Balance(program.settings.enabled, account.balance, expires_at)

    async def history(self, customer_id: str, *, before: int | None, limit: int) -> list[Entry]:
        await self.balance(customer_id)
        return await self._repository.entries(customer_id, before=before, limit=limit)

    async def find(self, email: str) -> CustomerPoints:
        return await self._points_of("email", email.strip().lower())

    async def adjust(
        self, customer_id: str, points: int, reason: str, *, expected_balance: int, actor_id: str
    ) -> CustomerPoints:
        current = (await self._points_of("id", customer_id)).balance.points
        if current != expected_balance:
            raise EditConflictError
        if points == 0:
            raise InvalidEditError("Enter how many points to add or remove.")
        if current + points < 0:
            raise InvalidEditError(f"This customer has only {current} points.")
        if not await self._repository.adjust(
            customer_id,
            points,
            reason,
            expected_balance=expected_balance,
            now=_now(),
            actor_id=actor_id,
        ):
            raise EditConflictError
        return await self._points_of("id", customer_id)

    async def _points_of(self, column: str, value: str) -> CustomerPoints:
        found = await self._repository.customer(column=column, value=value)
        if found is None:
            raise CustomerNotFoundError
        balance = await self.balance(found[0])
        entries = await self._repository.entries(found[0], before=None, limit=50)
        return CustomerPoints(*found, balance, entries)


def _now() -> int:
    return int(datetime.now(timezone.utc).timestamp())
