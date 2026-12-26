from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from decimal import Decimal
import uuid

from app.core.errors import ApplicationError
from app.core.text import slugify
from app.features.catalog_admin.models import Product
from app.features.catalog_admin.options import cut_id, unique_id
from app.features.catalog_admin.repository import D1CatalogAdminRepository
from app.features.catalog_admin.service import (
    CatalogUnavailableError,
    EditConflictError,
    InvalidEditError,
)
from app.features.shared_choices.lists import ChoiceList, SharedOption, link_same
from app.features.shared_choices.repository import D1SharedChoicesRepository, now_text

# With a question's ID in front, a choice's ID stays below 120 characters.
_MAX_OPTION_ID = 50


class ChoiceListNotFoundError(ApplicationError):
    status_code = 404
    code = "choice_list_not_found"
    message = "This list no longer exists."


class ChoiceListExistsError(ApplicationError):
    status_code = 409
    code = "choice_list_exists"
    message = "There is already a list with this name."


class ChoiceListInUseError(ApplicationError):
    status_code = 409
    code = "choice_list_in_use"
    message = "Products still use this list. Take it out of their options first."


@dataclass(frozen=True)
class ChoiceEdit:
    option_id: str | None
    name: str
    price: Decimal | None


@dataclass(frozen=True)
class Use:
    """A question that reads its choices from a list."""

    product_id: str
    product_name: str
    title: str
    min_select: int


class SharedChoicesService:
    def __init__(
        self, repository: D1SharedChoicesRepository, catalog: D1CatalogAdminRepository
    ) -> None:
        self._repository = repository
        self._catalog = catalog

    async def overview(self) -> list[tuple[ChoiceList, list[Use]]]:
        lists = await self._repository.lists()
        release = await self._catalog.active_release()
        products = await self._catalog.list_products(release.id) if release else []
        return [(choices, _uses(choices.id, products)) for choices in lists.values()]

    async def create(
        self,
        name: str,
        edits: Sequence[ChoiceEdit],
        *,
        release_id: str,
        use_where_same: bool,
        actor_id: str,
    ) -> tuple[ChoiceList, list[Use]]:
        """Adds a list. `use_where_same` also puts every question that offers
        exactly these choices now on it, which changes nothing for customers."""

        release = await self._catalog.active_release()
        if release is None:
            raise CatalogUnavailableError
        if release.id != release_id:
            raise EditConflictError
        lists = await self._repository.lists()
        if any(item.name.lower() == name.lower() for item in lists.values()):
            raise ChoiceListExistsError
        base = slugify(name)[:60].strip("-") or "list"
        choices = ChoiceList(
            base if base not in lists else f"{base}-{uuid.uuid4().hex[:6]}",
            name,
            _options(edits, []),
            now_text(),
        )
        linked = []
        if use_where_same:
            for product in await self._catalog.list_products(release.id):
                variants = link_same(product.variants, choices)
                if variants is not None:
                    linked.append((product, variants))
        if not await self._repository.create(
            choices,
            release_id=release.id,
            linked=[(product.product_id, product.updated_at, v) for product, v in linked],
            actor_id=actor_id,
            summary={
                "name": name,
                "choices": [option.name for option in choices.options],
                "products": [product.name for product, _ in linked],
            },
        ):
            raise EditConflictError
        return await self._one(choices.id)

    async def update(
        self, list_id: str, name: str, edits: Sequence[ChoiceEdit], updated_at: str, *, actor_id: str
    ) -> tuple[ChoiceList, list[Use]]:
        before, uses = await self._one(list_id)
        if before.updated_at != updated_at:
            raise EditConflictError
        if any(
            item.name.lower() == name.lower() and item.id != list_id
            for item in (await self._repository.lists()).values()
        ):
            raise ChoiceListExistsError
        options = _options(edits, before.options)
        short = next((use for use in uses if use.min_select > len(options)), None)
        if short:
            raise InvalidEditError(
                f"{short.product_name} asks for {short.min_select} choices in "
                f"{short.title!r}, so the list needs at least that many."
            )
        after = ChoiceList(list_id, name, options, now_text())
        if (before.name, before.options) != (name, options):
            changes = {
                "name": {"from": before.name, "to": name} if before.name != name else name,
                "choices": {"from": _texts(before.options), "to": _texts(options)},
            }
            if not await self._repository.update(
                after, replaces=updated_at, actor_id=actor_id, summary=changes
            ):
                raise EditConflictError
        return await self._one(list_id)

    async def remove(self, list_id: str, updated_at: str, *, actor_id: str) -> None:
        choices, uses = await self._one(list_id)
        if choices.updated_at != updated_at:
            raise EditConflictError
        if uses:
            raise ChoiceListInUseError
        release = await self._catalog.active_release()
        if not await self._repository.delete(
            choices, release_id=release.id if release else "", actor_id=actor_id
        ):
            raise EditConflictError

    async def _one(self, list_id: str) -> tuple[ChoiceList, list[Use]]:
        for choices, uses in await self.overview():
            if choices.id == list_id:
                return choices, uses
        raise ChoiceListNotFoundError


def _uses(list_id: str, products: list[Product]) -> list[Use]:
    """Each question once per product; sizes may ask it with other minimums."""

    found: dict[tuple[str, str], Use] = {}
    for product in products:
        for variant in product.variants:
            for group in variant.get("modifierGroups", []):
                if group.get("listId") != list_id:
                    continue
                key = (product.product_id, group["title"])
                minimum = int(group.get("minSelect", 0))
                if key not in found or minimum > found[key].min_select:
                    found[key] = Use(product.product_id, product.name, group["title"], minimum)
    return list(found.values())


def _options(edits: Sequence[ChoiceEdit], stored: list[SharedOption]) -> list[SharedOption]:
    known = {option.option_id for option in stored}
    taken = set(known)
    options: list[SharedOption] = []
    for edit in edits:
        if edit.option_id is None:
            option_id = unique_id(cut_id(slugify(edit.name) or "option", _MAX_OPTION_ID), taken)
            taken.add(option_id)
        elif edit.option_id in known:
            option_id = edit.option_id
        else:
            raise InvalidEditError(f"{edit.name!r} refers to a choice this list does not have.")
        if any(option.option_id == option_id for option in options):
            raise InvalidEditError(f"{edit.name!r} is listed twice.")
        if any(option.name.casefold() == edit.name.casefold() for option in options):
            raise InvalidEditError(f"Two choices are called {edit.name!r}.")
        options.append(SharedOption(option_id, edit.name, edit.price or None))
    return options


def _texts(options: list[SharedOption]) -> list[str]:
    return [f"{o.name} (+${o.price:.2f})" if o.price else o.name for o in options]
