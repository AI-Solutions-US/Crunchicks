from __future__ import annotations

from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any
import uuid

from app.core.errors import ApplicationError
from app.features.catalog_admin.repository import D1CatalogAdminRepository
from app.features.catalog_admin.service import (
    CatalogUnavailableError,
    EditConflictError,
    InvalidEditError,
)
from app.features.menu.ports import MenuRepository
from app.features.rewards.models import Program, ProgramSettings, Reward, RewardFields
from app.features.rewards.repository import D1RewardsRepository


DAY = 24 * 60 * 60
WARNING_DAYS = 30


class RewardNotFoundError(ApplicationError):
    status_code = 404
    code = "reward_not_found"
    message = "This reward no longer exists."


class RewardExistsError(ApplicationError):
    status_code = 409
    code = "reward_exists"
    message = "There is already a reward for this product and size."


@dataclass(frozen=True)
class MenuPrice:
    product_id: str
    variant_id: str
    amount: Decimal


@dataclass(frozen=True)
class Overview:
    program: Program
    rewards: list[Reward]
    prices: list[MenuPrice]


@dataclass(frozen=True)
class PublicReward:
    id: str
    points: int
    product_id: str
    product_name: str
    # None when the product has one size only.
    variant_name: str | None
    media_refs: list[Any]


class RewardsService:
    def __init__(
        self,
        repository: D1RewardsRepository,
        catalog: D1CatalogAdminRepository,
        menu: MenuRepository,
    ) -> None:
        self._repository = repository
        self._catalog = catalog
        self._menu = menu

    async def public(self) -> tuple[ProgramSettings, list[PublicReward]]:
        """What customers see. A reward that no restaurant sells is left out."""

        settings = (await self._repository.program()).settings
        release = await self._catalog.active_release() if settings.enabled else None
        if release is None:
            return settings, []
        rewards = [r for r in await self._repository.rewards() if r.fields.published]
        products = {
            product.product_id: product
            for product in await self._menu.get_products(
                release.id, sorted({reward.fields.product_id for reward in rewards})
            )
        }
        sold = await self._repository.lowest_prices(release.id)
        shown = []
        for reward in rewards:
            fields = reward.fields
            product = products.get(fields.product_id)
            if product is None or (fields.product_id, fields.variant_id) not in sold:
                continue
            sizes = [variant for variant in product.variants if variant.status == "active"]
            size = next((v for v in sizes if v.variant_id == fields.variant_id), None)
            if size is not None:
                shown.append(
                    PublicReward(
                        reward.id,
                        fields.points,
                        product.product_id,
                        product.name,
                        size.name if len(sizes) > 1 else None,
                        product.media_refs,
                    )
                )
        return settings, shown

    async def overview(self) -> Overview:
        release = await self._catalog.active_release()
        prices = await self._repository.lowest_prices(release.id) if release else {}
        return Overview(
            await self._repository.program(),
            await self._repository.rewards(),
            [MenuPrice(*key, amount) for key, amount in prices.items()],
        )

    async def save_program(
        self, settings: ProgramSettings, updated_at: str, *, actor_id: str
    ) -> Program:
        before = await self._repository.program()
        if before.updated_at != updated_at:
            raise EditConflictError
        changes = _changes(asdict(before.settings), asdict(settings))
        if changes and not await self._repository.save_program(
            settings,
            expiry_not_before=_expiry_not_before(before, settings),
            replaces=updated_at,
            actor_id=actor_id,
            summary=changes,
        ):
            raise EditConflictError
        return await self._repository.program()

    async def create(self, fields: RewardFields, *, actor_id: str) -> Reward:
        summary = await self._describe(fields)
        reward_id = uuid.uuid4().hex
        if not await self._repository.create(
            reward_id, fields, actor_id=actor_id, summary=summary
        ):
            raise RewardExistsError
        return await self._one(reward_id)

    async def update(
        self, reward_id: str, fields: RewardFields, updated_at: str, *, actor_id: str
    ) -> Reward:
        before = await self._one(reward_id)
        if before.updated_at != updated_at:
            raise EditConflictError
        if before.fields == fields:
            return before
        same_item = (before.fields.product_id, before.fields.variant_id) == (
            fields.product_id,
            fields.variant_id,
        )
        # A reward whose product left the menu can still be hidden.
        name = {} if same_item else await self._describe(fields)
        if any(
            other.id != reward_id
            and (other.fields.product_id, other.fields.variant_id)
            == (fields.product_id, fields.variant_id)
            for other in await self._repository.rewards()
        ):
            raise RewardExistsError
        summary = {**name, **_changes(asdict(before.fields), asdict(fields))}
        if not await self._repository.update(
            reward_id, fields, replaces=updated_at, actor_id=actor_id, summary=summary
        ):
            raise EditConflictError
        return await self._one(reward_id)

    async def reorder(self, reward_ids: list[str], *, actor_id: str) -> None:
        if len(set(reward_ids)) != len(reward_ids):
            raise InvalidEditError("A reward is listed twice.")
        if not await self._repository.reorder(reward_ids, actor_id=actor_id):
            raise EditConflictError

    async def _one(self, reward_id: str) -> Reward:
        for reward in await self._repository.rewards():
            if reward.id == reward_id:
                return reward
        raise RewardNotFoundError

    async def _describe(self, fields: RewardFields) -> dict[str, Any]:
        """The names for the audit trail; fails when the menu does not have the size."""

        release = await self._catalog.active_release()
        if release is None:
            raise CatalogUnavailableError
        product = await self._catalog.get_product(release.id, fields.product_id)
        if product is None:
            raise InvalidEditError("This product is not on the menu.")
        for variant in product.variants:
            if variant["variantId"] == fields.variant_id:
                return {
                    "product": product.name,
                    "size": variant["name"],
                    "points": fields.points,
                    "published": fields.published,
                }
        raise InvalidEditError(f"{product.name} does not have this size.")


def _expiry_not_before(before: Program, after: ProgramSettings) -> int:
    """Points keep their full time after a pause, and a while after a shorter expiry."""

    now = int(datetime.now(timezone.utc).timestamp())
    earliest = before.expiry_not_before
    if after.enabled and not before.settings.enabled:
        return max(earliest, now + after.expiry_days * DAY)
    shorter_by = before.settings.expiry_days - after.expiry_days
    if shorter_by > 0:
        return max(earliest - shorter_by * DAY, now + WARNING_DAYS * DAY)
    return earliest


def _changes(before: dict[str, Any], after: dict[str, Any]) -> dict[str, Any]:
    return {
        key: {"from": before[key], "to": value}
        for key, value in after.items()
        if before[key] != value
    }
