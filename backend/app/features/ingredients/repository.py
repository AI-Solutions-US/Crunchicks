"""D1 adapter for ingredients, recipes, and the links of choices.

Every write is one atomic batch: first the audit event, written only if its
condition holds (nobody changed the data in between), then the changes, each
run only if that event exists. Looking the event up tells whether it was saved.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import asdict
from datetime import datetime, timezone
import json
from typing import Any
import uuid

from app.core.audit import audit_statement
from app.db.d1 import D1Database, Row, Statement
from app.features.catalog_admin.repository import SCOPE_ID
from app.features.ingredients.models import (
    Ingredient,
    IngredientPhoto,
    Library,
    OptionLink,
    Recipe,
    RecipePart,
    option_key,
)
from app.features.photos.models import PhotoFile

_SAVED = "EXISTS (SELECT 1 FROM audit_events WHERE id = ?)"
_UNUSED = (
    "NOT EXISTS (SELECT 1 FROM option_ingredients WHERE ingredient_id = ?) "
    "AND NOT EXISTS (SELECT 1 FROM product_recipes, json_each(parts_json) "
    "WHERE json_extract(json_each.value, '$.ingredientId') = ?)"
)
# True when every ID in a JSON list of IDs is an ingredient.
_ALL_KNOWN = (
    "NOT EXISTS (SELECT 1 FROM json_each(?) "
    "WHERE json_each.value NOT IN (SELECT id FROM food_ingredients))"
)


class D1IngredientRepository:
    def __init__(self, database: D1Database) -> None:
        self._database = database

    # --- Reads -------------------------------------------------------------

    async def library(self) -> Library:
        photos = await self._database.fetch_all("SELECT * FROM food_ingredient_photos")
        ingredients = await self._database.fetch_all("SELECT * FROM food_ingredients ORDER BY name")
        recipes = await self._database.fetch_all("SELECT * FROM product_recipes ORDER BY product_id")
        links = await self._database.fetch_all(
            "SELECT option_name, ingredient_id FROM option_ingredients ORDER BY option_key"
        )
        return Library(
            ingredients=[_to_ingredient(row, photos) for row in ingredients],
            recipes=[_to_recipe(row) for row in recipes],
            links=[OptionLink(row["option_name"], row["ingredient_id"]) for row in links],
        )

    async def get(self, ingredient_id: str) -> Ingredient | None:
        row = await self._database.fetch_one(
            "SELECT * FROM food_ingredients WHERE id = ?", ingredient_id
        )
        if row is None:
            return None
        photos = await self._database.fetch_all(
            "SELECT * FROM food_ingredient_photos WHERE ingredient_id = ?", ingredient_id
        )
        return _to_ingredient(row, photos)

    async def is_used(self, ingredient_id: str) -> bool:
        row = await self._database.fetch_one(
            f"SELECT 1 AS free WHERE {_UNUSED}", ingredient_id, ingredient_id
        )
        return row is None

    async def get_recipe(self, product_id: str) -> Recipe | None:
        row = await self._database.fetch_one(
            "SELECT * FROM product_recipes WHERE product_id = ?", product_id
        )
        return _to_recipe(row) if row is not None else None

    async def menu_product_ids(self) -> set[str]:
        rows = await self._database.fetch_all(
            "SELECT product_id FROM catalog_products WHERE release_id = "
            "(SELECT id FROM catalog_releases WHERE scope_id = ? AND status = 'published' "
            "ORDER BY version DESC LIMIT 1)",
            SCOPE_ID,
        )
        return {row["product_id"] for row in rows}

    # --- Ingredients -------------------------------------------------------

    async def create(self, ingredient: Ingredient, *, actor_id: str) -> bool:
        return await self._commit(
            "ingredient.added",
            ("ingredient", ingredient.id),
            actor_id,
            _describe(ingredient),
            Statement(
                "NOT EXISTS (SELECT 1 FROM food_ingredients WHERE id = ? OR name = ?)",
                (ingredient.id, ingredient.name),
            ),
            [_insert_ingredients([ingredient], ingredient.updated_at)],
        )

    async def update(self, before: Ingredient, after: Ingredient, *, actor_id: str) -> bool:
        old, new = _describe(before), _describe(after)
        return await self._commit(
            "ingredient.updated",
            ("ingredient", before.id),
            actor_id,
            {key: {"from": old[key], "to": new[key]} for key in new if old[key] != new[key]},
            Statement(
                "EXISTS (SELECT 1 FROM food_ingredients WHERE id = ? AND updated_at = ?) "
                "AND NOT EXISTS (SELECT 1 FROM food_ingredients WHERE name = ? AND id <> ?)",
                (before.id, before.updated_at, after.name, before.id),
            ),
            [
                Statement(
                    "UPDATE food_ingredients SET name = ?, kind = ?, drawing = ?, updated_at = ? "
                    "WHERE id = ?",
                    (after.name, after.kind, after.drawing, after.updated_at, before.id),
                )
            ],
        )

    async def delete(self, ingredient: Ingredient, *, actor_id: str) -> bool:
        return await self._commit(
            "ingredient.removed",
            ("ingredient", ingredient.id),
            actor_id,
            {"name": ingredient.name},
            Statement(
                "EXISTS (SELECT 1 FROM food_ingredients WHERE id = ? AND updated_at = ?) "
                f"AND {_UNUSED}",
                (ingredient.id, ingredient.updated_at, ingredient.id, ingredient.id),
            ),
            [Statement("DELETE FROM food_ingredients WHERE id = ?", (ingredient.id,))],
        )

    # --- Photos ------------------------------------------------------------

    async def save_draft(
        self, ingredient: Ingredient, photo: IngredientPhoto, *, replaces: str | None, actor_id: str
    ) -> bool:
        files = json.dumps([asdict(file) for file in photo.files], separators=(",", ":"))
        return await self._commit(
            "ingredient.photo_uploaded",
            ("ingredient", ingredient.id),
            actor_id,
            {"name": ingredient.name, "aiMade": photo.ai_made},
            Statement(
                "EXISTS (SELECT 1 FROM food_ingredients WHERE id = ?) AND (SELECT photo_id "
                "FROM food_ingredient_photos WHERE ingredient_id = ? AND state = 'draft') IS ?",
                (ingredient.id, ingredient.id, replaces),
            ),
            [
                Statement(
                    "DELETE FROM food_ingredient_photos WHERE state = 'draft' AND ingredient_id = ?",
                    (ingredient.id,),
                ),
                Statement(
                    "INSERT INTO food_ingredient_photos "
                    "(ingredient_id, state, photo_id, files_json, created_at, ai_made) "
                    "SELECT ?, 'draft', ?, ?, ?, ? WHERE 1 = 1",
                    (ingredient.id, photo.photo_id, files, now_text(), int(photo.ai_made)),
                ),
            ],
        )

    async def approve_draft(self, ingredient: Ingredient, photo_id: str, *, actor_id: str) -> bool:
        return await self._commit(
            "ingredient.photo_approved",
            ("ingredient", ingredient.id),
            actor_id,
            {"name": ingredient.name},
            _photo_is(ingredient.id, photo_id, "draft"),
            [
                Statement(
                    "DELETE FROM food_ingredient_photos "
                    "WHERE state = 'approved' AND ingredient_id = ?",
                    (ingredient.id,),
                ),
                Statement(
                    "UPDATE food_ingredient_photos SET state = 'approved' WHERE photo_id = ?",
                    (photo_id,),
                ),
            ],
        )

    async def delete_photo(
        self, ingredient: Ingredient, photo: IngredientPhoto, *, actor_id: str
    ) -> bool:
        return await self._commit(
            "ingredient.photo_removed",
            ("ingredient", ingredient.id),
            actor_id,
            {"name": ingredient.name, "state": photo.state},
            _photo_is(ingredient.id, photo.photo_id, photo.state),
            [
                Statement(
                    "DELETE FROM food_ingredient_photos WHERE photo_id = ?", (photo.photo_id,)
                )
            ],
        )

    # --- Recipes and links -------------------------------------------------

    async def save_recipe(
        self, recipe: Recipe, *, replaces: str | None, names: Sequence[str], actor_id: str
    ) -> bool:
        ids = json.dumps([part.ingredient_id for part in recipe.parts if part.ingredient_id])
        return await self._commit(
            "recipe.updated",
            ("product", recipe.product_id),
            actor_id,
            {"ingredients": list(names), "style": recipe.style},
            Statement(
                "(SELECT updated_at FROM product_recipes WHERE product_id = ?) IS ? "
                f"AND {_ALL_KNOWN}",
                (recipe.product_id, replaces, ids),
            ),
            [
                Statement("DELETE FROM product_recipes WHERE product_id = ?", (recipe.product_id,)),
                _insert_recipes([recipe], recipe.updated_at),
            ],
        )

    async def save_links(
        self,
        links: Sequence[OptionLink],
        removed: Sequence[str],
        *,
        summary: dict[str, Any],
        actor_id: str,
    ) -> bool:
        keys = json.dumps([option_key(name) for name in (*removed, *(x.option_name for x in links))])
        return await self._commit(
            "choices.linked",
            ("menu", SCOPE_ID),
            actor_id,
            summary,
            Statement(_ALL_KNOWN, (json.dumps([link.ingredient_id for link in links]),)),
            [
                Statement(
                    "DELETE FROM option_ingredients "
                    "WHERE option_key IN (SELECT value FROM json_each(?))",
                    (keys,),
                ),
                _insert_links(links, now_text()),
            ],
        )

    async def set_up(
        self,
        ingredients: Sequence[Ingredient],
        recipes: Sequence[Recipe],
        links: Sequence[OptionLink],
        *,
        actor_id: str,
    ) -> None:
        """Adds what is missing. Anything staff saved before stays as it is."""

        now = now_text()
        await self._commit(
            "ingredients.set_up",
            ("menu", SCOPE_ID),
            actor_id,
            {"ingredients": len(ingredients), "products": len(recipes), "choices": len(links)},
            Statement("1 = 1", ()),
            [
                _insert_ingredients(ingredients, now),
                _insert_recipes(recipes, now),
                _insert_links(links, now),
            ],
        )

    async def _commit(
        self,
        action: str,
        resource: tuple[str, str],
        actor_id: str,
        summary: dict[str, Any],
        condition: Statement,
        changes: Sequence[Statement],
    ) -> bool:
        event_id = uuid.uuid4().hex
        await self._database.run_batch(
            [
                audit_statement(
                    action,
                    actor_id=actor_id,
                    resource_type=resource[0],
                    resource_id=resource[1],
                    summary=summary,
                    event_id=event_id,
                    condition=condition,
                ),
                *(_only_if_saved(change, event_id) for change in changes),
            ]
        )
        row = await self._database.fetch_one(
            "SELECT 1 AS saved FROM audit_events WHERE id = ?", event_id
        )
        return row is not None


def now_text() -> str:
    return datetime.now(timezone.utc).isoformat()


def _only_if_saved(change: Statement, event_id: str) -> Statement:
    """Every change below ends in its WHERE clause, so a condition can follow."""

    return Statement(f"{change.sql} AND {_SAVED}", (*change.params, event_id))


def _photo_is(ingredient_id: str, photo_id: str, state: str) -> Statement:
    return Statement(
        "EXISTS (SELECT 1 FROM food_ingredient_photos "
        "WHERE ingredient_id = ? AND photo_id = ? AND state = ?)",
        (ingredient_id, photo_id, state),
    )


# Lists travel as one JSON value, because D1 allows 100 parameters a statement.


def _insert_ingredients(ingredients: Sequence[Ingredient], now: str) -> Statement:
    rows = json.dumps([{"id": item.id, **_describe(item)} for item in ingredients])
    return Statement(
        "INSERT OR IGNORE INTO food_ingredients (id, name, kind, drawing, created_at, updated_at) "
        "SELECT json_extract(value, '$.id'), json_extract(value, '$.name'), "
        "json_extract(value, '$.kind'), json_extract(value, '$.drawing'), ?, ? "
        "FROM json_each(?) WHERE 1 = 1",
        (now, now, rows),
    )


def _insert_recipes(recipes: Sequence[Recipe], now: str) -> Statement:
    rows = json.dumps(
        [
            {
                "productId": recipe.product_id,
                "parts": _parts_document(recipe),
                "style": recipe.style,
            }
            for recipe in recipes
        ]
    )
    return Statement(
        "INSERT OR IGNORE INTO product_recipes (product_id, parts_json, style, updated_at) "
        "SELECT json_extract(value, '$.productId'), json_extract(value, '$.parts'), "
        "json_extract(value, '$.style'), ? "
        "FROM json_each(?) WHERE 1 = 1",
        (now, rows),
    )


def _insert_links(links: Sequence[OptionLink], now: str) -> Statement:
    rows = json.dumps(
        [
            {
                "key": option_key(link.option_name),
                "name": link.option_name,
                "ingredient": link.ingredient_id,
            }
            for link in links
        ]
    )
    return Statement(
        "INSERT OR IGNORE INTO option_ingredients "
        "(option_key, option_name, ingredient_id, updated_at) "
        "SELECT json_extract(value, '$.key'), json_extract(value, '$.name'), "
        "json_extract(value, '$.ingredient'), ? FROM json_each(?) WHERE 1 = 1",
        (now, rows),
    )


def _describe(ingredient: Ingredient) -> dict[str, Any]:
    return {"name": ingredient.name, "kind": ingredient.kind, "drawing": ingredient.drawing}


def _parts_document(recipe: Recipe) -> list[dict[str, str | None]]:
    return [
        {
            "ingredientId": part.ingredient_id,
            "optionGroup": part.option_group,
            "label": part.label,
            "place": part.place,
            "size": part.size,
        }
        for part in recipe.parts
    ]


def _to_ingredient(row: Row, photos: Sequence[Row]) -> Ingredient:
    return Ingredient(
        id=row["id"],
        name=row["name"],
        kind=row["kind"],
        drawing=row["drawing"],
        updated_at=row["updated_at"],
        photos=[
            IngredientPhoto(
                photo_id=photo["photo_id"],
                state=photo["state"],
                files=[PhotoFile(**file) for file in json.loads(photo["files_json"])],
                ai_made=bool(photo["ai_made"]),
            )
            for photo in photos
            if photo["ingredient_id"] == row["id"]
        ],
    )


def _to_recipe(row: Row) -> Recipe:
    return Recipe(
        product_id=row["product_id"],
        parts=[
            RecipePart(
                ingredient_id=part.get("ingredientId"),
                label=part["label"],
                place=part["place"],
                # Missing in recipes saved before dishes could be arranged.
                option_group=part.get("optionGroup"),
                size=part.get("size") or "normal",
            )
            for part in json.loads(row["parts_json"])
        ],
        updated_at=row["updated_at"],
        style=row["style"],
    )
