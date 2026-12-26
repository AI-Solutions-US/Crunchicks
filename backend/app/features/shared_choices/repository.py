from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime, timezone
import json
from typing import Any
import uuid

from app.core.audit import audit_statement
from app.db.d1 import D1Database, Statement
from app.features.shared_choices.lists import ChoiceList, options_from_json, options_to_json

_COMMITTED = "EXISTS (SELECT 1 FROM audit_events WHERE id = ?)"


def now_text() -> str:
    return datetime.now(timezone.utc).isoformat()


async def load_lists(database: D1Database) -> dict[str, ChoiceList]:
    """Every shared list by ID, in the order of their names."""

    rows = await database.fetch_all("SELECT * FROM shared_choice_lists ORDER BY name")
    return {
        row["id"]: ChoiceList(
            row["id"], row["name"], options_from_json(row["options_json"]), row["updated_at"]
        )
        for row in rows
    }


class D1SharedChoicesRepository:
    """Writes return False when nothing was saved because the data changed."""

    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def lists(self) -> dict[str, ChoiceList]:
        return await load_lists(self._database)

    async def create(
        self,
        choices: ChoiceList,
        *,
        release_id: str,
        linked: Sequence[tuple[str, str, list[dict[str, Any]]]],
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool:
        """`linked`: product ID, its `updated_at`, and its variants on the list."""

        event_id = uuid.uuid4().hex
        # Only if none of the products changed since they were read.
        unchanged = json.dumps([[product_id, updated] for product_id, updated, _ in linked])
        statements = [
            Statement(
                "INSERT INTO shared_choice_lists (id, name, options_json, created_at, updated_at) "
                "SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS "
                "(SELECT 1 FROM shared_choice_lists WHERE id = ? OR name = ?) "
                "AND EXISTS (SELECT 1 FROM catalog_releases WHERE id = ? AND status = 'published') "
                "AND NOT EXISTS (SELECT 1 FROM json_each(?) AS seen WHERE NOT EXISTS "
                "(SELECT 1 FROM catalog_products WHERE release_id = ? "
                "AND product_id = json_extract(seen.value, '$[0]') "
                "AND updated_at = json_extract(seen.value, '$[1]')))",
                (
                    choices.id,
                    choices.name,
                    options_to_json(choices.options),
                    choices.updated_at,
                    choices.updated_at,
                    choices.id,
                    choices.name,
                    release_id,
                    unchanged,
                    release_id,
                ),
            ),
            self._audit("choice_list.created", choices, actor_id, summary, event_id),
            *(
                Statement(
                    "UPDATE catalog_products SET variants_json = ?, updated_at = ? "
                    f"WHERE release_id = ? AND product_id = ? AND {_COMMITTED}",
                    (
                        json.dumps(variants, ensure_ascii=False, separators=(",", ":")),
                        choices.updated_at,
                        release_id,
                        product_id,
                        event_id,
                    ),
                )
                for product_id, _, variants in linked
            ),
        ]
        return await self._commit(statements, event_id)

    async def update(
        self, choices: ChoiceList, *, replaces: str, actor_id: str, summary: dict[str, Any]
    ) -> bool:
        event_id = uuid.uuid4().hex
        return await self._commit(
            [
                Statement(
                    "UPDATE shared_choice_lists SET name = ?, options_json = ?, updated_at = ? "
                    "WHERE id = ? AND updated_at = ?",
                    (
                        choices.name,
                        options_to_json(choices.options),
                        choices.updated_at,
                        choices.id,
                        replaces,
                    ),
                ),
                self._audit("choice_list.updated", choices, actor_id, summary, event_id),
            ],
            event_id,
        )

    async def delete(self, choices: ChoiceList, *, release_id: str, actor_id: str) -> bool:
        """Only while no question on the published menu uses it."""

        event_id = uuid.uuid4().hex
        return await self._commit(
            [
                Statement(
                    "DELETE FROM shared_choice_lists WHERE id = ? AND updated_at = ? "
                    "AND NOT EXISTS (SELECT 1 FROM catalog_products, json_each(variants_json) AS v, "
                    "json_each(v.value, '$.modifierGroups') AS g WHERE release_id = ? "
                    "AND json_extract(g.value, '$.listId') = ?)",
                    (choices.id, choices.updated_at, release_id, choices.id),
                ),
                self._audit(
                    "choice_list.removed", choices, actor_id, {"name": choices.name}, event_id
                ),
            ],
            event_id,
        )

    def _audit(
        self,
        action: str,
        choices: ChoiceList,
        actor_id: str,
        summary: dict[str, Any],
        event_id: str,
    ) -> Statement:
        return audit_statement(
            action,
            actor_id=actor_id,
            resource_type="choice_list",
            resource_id=choices.id,
            summary=summary,
            event_id=event_id,
            condition=Statement("changes() = 1"),
        )

    async def _commit(self, statements: list[Statement], event_id: str) -> bool:
        await self._database.run_batch(statements)
        return (
            await self._database.fetch_one(
                "SELECT 1 AS saved FROM audit_events WHERE id = ?", event_id
            )
            is not None
        )
