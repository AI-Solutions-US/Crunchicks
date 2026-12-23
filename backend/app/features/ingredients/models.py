from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

from app.features.photos.models import PhotoFile, storage_key

Kind = Literal["bread", "protein", "topping", "sauce", "side", "drink", "other"]
PhotoState = Literal["draft", "approved"]
Place = Literal["stack", "side"]


@dataclass(frozen=True)
class IngredientPhoto:
    photo_id: str
    state: PhotoState
    files: list[PhotoFile]

    @property
    def keys(self) -> list[str]:
        return [storage_key(self.photo_id, file.name) for file in self.files]


@dataclass(frozen=True)
class Ingredient:
    id: str
    name: str
    kind: Kind
    drawing: str | None
    updated_at: str
    photos: list[IngredientPhoto] = field(default_factory=list)

    def photo(self, state: PhotoState) -> IngredientPhoto | None:
        return next((photo for photo in self.photos if photo.state == state), None)


@dataclass(frozen=True)
class RecipePart:
    ingredient_id: str
    label: str
    place: Place


@dataclass(frozen=True)
class Recipe:
    product_id: str
    parts: list[RecipePart]
    updated_at: str


@dataclass(frozen=True)
class OptionLink:
    option_name: str
    ingredient_id: str


@dataclass(frozen=True)
class Library:
    ingredients: list[Ingredient]
    recipes: list[Recipe]
    links: list[OptionLink]


def option_key(name: str) -> str:
    """Choices with the same name share one ingredient, in every product."""

    return " ".join(name.split()).lower()
