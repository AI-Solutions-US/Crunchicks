from __future__ import annotations

from collections.abc import Sequence
from dataclasses import replace
import logging
import uuid

from app.core.errors import ApplicationError
from app.core.text import slugify
from app.features.ingredients.models import (
    Ingredient,
    IngredientPhoto,
    Kind,
    Library,
    OptionLink,
    Recipe,
    RecipePart,
    Style,
    option_key,
)
from app.features.ingredients.repository import D1IngredientRepository, now_text
from app.features.photos.images import CONTENT_TYPES
from app.features.photos.models import PhotoFile
from app.features.photos.service import PhotoConflictError, PhotoNotFoundError, read_images
from app.storage.media import MediaStorage, MediaStorageError, MediaStorageUnavailableError

logger = logging.getLogger(__name__)


class IngredientNotFoundError(ApplicationError):
    status_code = 404
    code = "ingredient_not_found"
    message = "This ingredient no longer exists."


class RecipeProductNotFoundError(ApplicationError):
    status_code = 404
    code = "recipe_product_not_found"
    message = "This product is not on the current menu."


class IngredientConflictError(ApplicationError):
    status_code = 409
    code = "edit_conflict"
    message = "Someone else changed this. Reload the page and try again."


class IngredientExistsError(ApplicationError):
    status_code = 409
    code = "ingredient_exists"
    message = "There is already an ingredient with this name."


class IngredientInUseError(ApplicationError):
    status_code = 409
    code = "ingredient_in_use"
    message = "This ingredient is still used. Take it out of its products and choices first."


class UnknownIngredientError(ApplicationError):
    status_code = 422
    code = "unknown_ingredient"
    message = "One of the ingredients no longer exists. Reload the page and try again."


class IngredientService:
    def __init__(self, repository: D1IngredientRepository, storage: MediaStorage | None) -> None:
        self._repository = repository
        self._storage = storage

    @property
    def storage_ready(self) -> bool:
        return self._storage is not None

    async def library(self) -> Library:
        return await self._repository.library()

    # --- Ingredients -------------------------------------------------------

    async def create(
        self, name: str, kind: Kind, drawing: str | None, *, actor_id: str
    ) -> Ingredient:
        library = await self._repository.library()
        if _named(library, name):
            raise IngredientExistsError
        taken = {item.id for item in library.ingredients}
        # Names without Latin letters give no usable ID.
        base = slugify(name)[:60] or "ingredient"
        ingredient_id = base if base not in taken else f"{base}-{uuid.uuid4().hex[:6]}"
        ingredient = Ingredient(ingredient_id, name, kind, drawing, now_text())
        if not await self._repository.create(ingredient, actor_id=actor_id):
            raise IngredientExistsError
        return ingredient

    async def update(
        self,
        ingredient_id: str,
        *,
        name: str,
        kind: Kind,
        drawing: str | None,
        updated_at: str,
        actor_id: str,
    ) -> Ingredient:
        library = await self._repository.library()
        before = next((item for item in library.ingredients if item.id == ingredient_id), None)
        if before is None:
            raise IngredientNotFoundError
        if before.updated_at != updated_at:
            raise IngredientConflictError
        if _named(library, name, besides=ingredient_id):
            raise IngredientExistsError
        if (before.name, before.kind, before.drawing) == (name, kind, drawing):
            return before
        after = replace(before, name=name, kind=kind, drawing=drawing, updated_at=now_text())
        if not await self._repository.update(before, after, actor_id=actor_id):
            raise IngredientConflictError
        return after

    async def remove(self, ingredient_id: str, updated_at: str, *, actor_id: str) -> None:
        ingredient = await self._get(ingredient_id)
        if ingredient.updated_at != updated_at:
            raise IngredientConflictError
        if await self._repository.is_used(ingredient_id):
            raise IngredientInUseError
        if not await self._repository.delete(ingredient, actor_id=actor_id):
            raise IngredientConflictError
        for photo in ingredient.photos:
            await self._delete_files(photo)

    # --- Photos ------------------------------------------------------------

    async def upload_photo(
        self,
        ingredient_id: str,
        encoded_files: list[str],
        replaces: str | None,
        *,
        ai_made: bool = False,
        actor_id: str,
    ) -> Ingredient:
        """Stores a draft. The approved photo stays in use until this one is approved."""

        storage = self._require_storage()
        images = read_images(encoded_files)
        ingredient = await self._get(ingredient_id)
        previous = ingredient.photo("draft")
        if (previous.photo_id if previous else None) != replaces:
            raise PhotoConflictError
        photo = IngredientPhoto(
            photo_id=uuid.uuid4().hex,
            state="draft",
            files=[
                PhotoFile(f"{info.width}.{info.extension}", info.width, info.height)
                for info, _ in images
            ],
            ai_made=ai_made,
        )
        # Files first: a saved photo must never point at missing files.
        try:
            for (info, data), key in zip(images, photo.keys):
                await storage.put(key, data, CONTENT_TYPES[info.extension])
        except (MediaStorageError, OSError):
            await self._delete_files(photo)
            raise
        if not await self._repository.save_draft(
            ingredient, photo, replaces=replaces, actor_id=actor_id
        ):
            await self._delete_files(photo)
            raise PhotoConflictError
        if previous is not None:
            await self._delete_files(previous)
        return await self._get(ingredient_id)

    async def approve_photo(self, ingredient_id: str, photo_id: str, *, actor_id: str) -> Ingredient:
        ingredient = await self._get(ingredient_id)
        draft = ingredient.photo("draft")
        if draft is None or draft.photo_id != photo_id:
            raise PhotoConflictError
        if not await self._repository.approve_draft(ingredient, photo_id, actor_id=actor_id):
            raise PhotoConflictError
        previous = ingredient.photo("approved")
        if previous is not None:
            await self._delete_files(previous)
        return await self._get(ingredient_id)

    async def remove_photo(self, ingredient_id: str, photo_id: str, *, actor_id: str) -> Ingredient:
        ingredient = await self._get(ingredient_id)
        photo = next((item for item in ingredient.photos if item.photo_id == photo_id), None)
        if photo is None:
            raise PhotoNotFoundError
        if not await self._repository.delete_photo(ingredient, photo, actor_id=actor_id):
            raise PhotoConflictError
        await self._delete_files(photo)
        return await self._get(ingredient_id)

    # --- Recipes and links -------------------------------------------------

    async def save_recipe(
        self,
        product_id: str,
        parts: list[RecipePart],
        replaces: str | None,
        *,
        style: Style | None,
        actor_id: str,
    ) -> Recipe:
        if product_id not in await self._repository.menu_product_ids():
            raise RecipeProductNotFoundError
        library = await self._repository.library()
        names = {item.id: item.name for item in library.ingredients}
        if any(part.ingredient_id not in names for part in parts if part.ingredient_id):
            raise UnknownIngredientError
        current = next((item for item in library.recipes if item.product_id == product_id), None)
        if (current.updated_at if current else None) != replaces:
            raise IngredientConflictError
        if current is not None and (current.parts, current.style) == (parts, style):
            return current
        recipe = Recipe(product_id, parts, now_text(), style)
        if not await self._repository.save_recipe(
            recipe,
            replaces=replaces,
            names=[
                names[part.ingredient_id] if part.ingredient_id else f"Choice: {part.option_group}"
                for part in parts
            ],
            actor_id=actor_id,
        ):
            raise IngredientConflictError
        return recipe

    async def link_options(
        self, changes: Sequence[tuple[str, str | None]], *, actor_id: str
    ) -> list[OptionLink]:
        """Links choices, by name, to an ingredient; None takes a link away."""

        library = await self._repository.library()
        names = {item.id: item.name for item in library.ingredients}
        if any(ingredient_id not in names for _, ingredient_id in changes if ingredient_id):
            raise UnknownIngredientError
        links = [OptionLink(name, ingredient_id) for name, ingredient_id in changes if ingredient_id]
        removed = [name for name, ingredient_id in changes if not ingredient_id]
        saved = await self._repository.save_links(
            links,
            removed,
            summary={
                "choices": [f"{link.option_name}: {names[link.ingredient_id]}" for link in links]
                + [f"{name}: none" for name in removed]
            },
            actor_id=actor_id,
        )
        if not saved:
            raise UnknownIngredientError
        return (await self._repository.library()).links

    async def set_up(
        self,
        ingredients: Sequence[Ingredient],
        recipes: Sequence[Recipe],
        links: Sequence[OptionLink],
        *,
        actor_id: str,
    ) -> Library:
        """Adds what the library does not have yet, and changes nothing else."""

        library = await self._repository.library()
        ids = {item.id for item in library.ingredients}
        names = {item.name.lower() for item in library.ingredients}
        added: list[Ingredient] = []
        for item in ingredients:
            if item.id not in ids and item.name.lower() not in names:
                added.append(item)
                ids.add(item.id)
                names.add(item.name.lower())
        used = {
            part.ingredient_id for recipe in recipes for part in recipe.parts if part.ingredient_id
        }
        if not (used | {link.ingredient_id for link in links}) <= ids:
            raise UnknownIngredientError

        on_menu = await self._repository.menu_product_ids()
        with_recipe = {item.product_id for item in library.recipes}
        linked = {option_key(item.option_name) for item in library.links}
        new_recipes = [
            item for item in recipes if item.product_id in on_menu - with_recipe and item.parts
        ]
        new_links = [item for item in links if option_key(item.option_name) not in linked]
        if added or new_recipes or new_links:
            await self._repository.set_up(added, new_recipes, new_links, actor_id=actor_id)
        return await self._repository.library()

    async def _get(self, ingredient_id: str) -> Ingredient:
        ingredient = await self._repository.get(ingredient_id)
        if ingredient is None:
            raise IngredientNotFoundError
        return ingredient

    def _require_storage(self) -> MediaStorage:
        if self._storage is None:
            raise MediaStorageUnavailableError
        return self._storage

    async def _delete_files(self, photo: IngredientPhoto) -> None:
        """Best effort: a file left behind costs a little storage, nothing else."""

        if self._storage is None:
            return
        try:
            await self._storage.delete(photo.keys)
        except (MediaStorageError, OSError):
            logger.warning("Could not delete the files of photo %s", photo.photo_id)


def _named(library: Library, name: str, *, besides: str | None = None) -> bool:
    return any(
        item.name.lower() == name.lower() and item.id != besides for item in library.ingredients
    )
