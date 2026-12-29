from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ProgramSettings:
    """What an admin can set about the program."""

    enabled: bool
    points_per_dollar: int
    expiry_days: int
    rewards_per_order: int
    earning_orders_per_day: int


@dataclass(frozen=True)
class Program:
    settings: ProgramSettings
    updated_at: str
    # Unix seconds; no points expire earlier.
    expiry_not_before: int


@dataclass(frozen=True)
class RewardFields:
    """What an admin can set about a reward: a size of a product, and its price in points."""

    product_id: str
    variant_id: str
    points: int
    published: bool


@dataclass(frozen=True)
class Reward:
    id: str
    fields: RewardFields
    updated_at: str
