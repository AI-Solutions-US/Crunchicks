from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
import json
from typing import Any
import uuid

from app.core.audit import audit_statement
from app.db.d1 import D1Database, Statement
from app.features.rewards.models import Program, ProgramSettings, Reward, RewardFields


def now_text() -> str:
    return datetime.now(timezone.utc).isoformat()


class D1RewardsRepository:
    """Writes return False when nothing was saved because the data changed."""

    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def program(self) -> Program:
        row = await self._database.fetch_one("SELECT * FROM reward_program WHERE id = 1")
        assert row is not None  # Added by the migration, and never removed.
        return Program(
            ProgramSettings(
                enabled=bool(row["enabled"]),
                points_per_dollar=row["points_per_dollar"],
                expiry_days=row["expiry_days"],
                rewards_per_order=row["rewards_per_order"],
                earning_orders_per_day=row["earning_orders_per_day"],
            ),
            row["updated_at"],
            row["expiry_not_before"],
        )

    async def rewards(self) -> list[Reward]:
        """Fewest points first."""

        rows = await self._database.fetch_all(
            "SELECT * FROM rewards ORDER BY points, display_order, id"
        )
        return [
            Reward(
                row["id"],
                RewardFields(
                    row["product_id"], row["variant_id"], row["points"], bool(row["published"])
                ),
                row["updated_at"],
            )
            for row in rows
        ]

    async def lowest_prices(self, release_id: str) -> dict[tuple[str, str], Decimal]:
        """The lowest price of each product and size, at any restaurant that sells it."""

        rows = await self._database.fetch_all(
            "SELECT DISTINCT product_id, variant_id, price_amount "
            "FROM restaurant_menu_entries WHERE release_id = ?",
            release_id,
        )
        prices: dict[tuple[str, str], Decimal] = {}
        for row in rows:
            key = (row["product_id"], row["variant_id"])
            price = Decimal(row["price_amount"])
            prices[key] = min(price, prices.get(key, price))
        return prices

    async def save_program(
        self,
        settings: ProgramSettings,
        *,
        expiry_not_before: int,
        replaces: str,
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool:
        return await self._commit(
            Statement(
                "UPDATE reward_program SET enabled = ?, points_per_dollar = ?, expiry_days = ?, "
                "rewards_per_order = ?, earning_orders_per_day = ?, "
                "expiry_not_before = ?, updated_at = ? WHERE id = 1 AND updated_at = ?",
                (
                    int(settings.enabled),
                    settings.points_per_dollar,
                    settings.expiry_days,
                    settings.rewards_per_order,
                    settings.earning_orders_per_day,
                    expiry_not_before,
                    now_text(),
                    replaces,
                ),
            ),
            "reward_program.updated",
            actor_id=actor_id,
            summary=summary,
        )

    async def create(
        self, reward_id: str, fields: RewardFields, *, actor_id: str, summary: dict[str, Any]
    ) -> bool:
        now = now_text()
        return await self._commit(
            Statement(
                "INSERT INTO rewards (id, product_id, variant_id, points, display_order, "
                "published, created_at, updated_at) SELECT ?, ?, ?, ?, "
                "(SELECT COALESCE(MAX(display_order), 0) + 1 FROM rewards), ?, ?, ? "
                "WHERE NOT EXISTS (SELECT 1 FROM rewards WHERE product_id = ? AND variant_id = ?)",
                (
                    reward_id,
                    fields.product_id,
                    fields.variant_id,
                    fields.points,
                    int(fields.published),
                    now,
                    now,
                    fields.product_id,
                    fields.variant_id,
                ),
            ),
            "reward.created",
            resource_id=reward_id,
            actor_id=actor_id,
            summary=summary,
        )

    async def update(
        self,
        reward_id: str,
        fields: RewardFields,
        *,
        replaces: str,
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool:
        return await self._commit(
            Statement(
                "UPDATE rewards SET product_id = ?, variant_id = ?, points = ?, published = ?, "
                "updated_at = ? WHERE id = ? AND updated_at = ? AND NOT EXISTS "
                "(SELECT 1 FROM rewards AS other WHERE other.product_id = ? "
                "AND other.variant_id = ? AND other.id <> ?)",
                (
                    fields.product_id,
                    fields.variant_id,
                    fields.points,
                    int(fields.published),
                    now_text(),
                    reward_id,
                    replaces,
                    fields.product_id,
                    fields.variant_id,
                    reward_id,
                ),
            ),
            "reward.updated",
            resource_id=reward_id,
            actor_id=actor_id,
            summary=summary,
        )

    async def reorder(self, reward_ids: list[str], *, actor_id: str) -> bool:
        """Only if `reward_ids` is still every reward there is."""

        ids = json.dumps(reward_ids)
        return await self._commit(
            Statement(
                "UPDATE rewards SET display_order = "
                "(SELECT key + 1 FROM json_each(?) WHERE value = rewards.id) "
                "WHERE (SELECT COUNT(*) FROM rewards) = ? AND NOT EXISTS "
                "(SELECT 1 FROM rewards AS other "
                "WHERE other.id NOT IN (SELECT value FROM json_each(?)))",
                (ids, len(reward_ids), ids),
            ),
            "reward.reordered",
            actor_id=actor_id,
            summary={},
            changes=len(reward_ids),
        )

    async def _commit(
        self,
        change: Statement,
        action: str,
        *,
        actor_id: str,
        summary: dict[str, Any],
        resource_id: str | None = None,
        changes: int = 1,
    ) -> bool:
        """Saves the change and its audit event, or neither."""

        event_id = uuid.uuid4().hex
        await self._database.run_batch(
            [
                change,
                audit_statement(
                    action,
                    actor_id=actor_id,
                    resource_type="reward" if resource_id else "reward_program",
                    resource_id=resource_id,
                    summary=summary,
                    event_id=event_id,
                    condition=Statement("changes() = ?", (changes,)),
                ),
            ]
        )
        return (
            await self._database.fetch_one(
                "SELECT 1 AS saved FROM audit_events WHERE id = ?", event_id
            )
            is not None
        )
