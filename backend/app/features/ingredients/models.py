from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

from app.features.photos.models import PhotoFile, storage_key

Kind = Literal["bread", "protein", "topping", "sauce", "side", "drink", "other"]
PhotoState = Literal["draft", "approved"]
Place = Literal["stack", "side"]
Size = Literal["small", "normal", "large"]
# How a dish comes apart in the product window.
Style = Literal["stack", "bowl", "none"]


@dataclass(frozen=True)
class IngredientPhoto:
    photo_id: str
    state: PhotoState
    files: list[PhotoFile]
    # Made with AI, not photographed.
    ai_made: bool = False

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
    """An ingredient, or what the customer chooses in the question `option_group`."""

    ingredient_id: str | None
    label: str
    place: Place
    option_group: str | None = None
    size: Size = "normal"


@dataclass(frozen=True)
class Recipe:
    product_id: str
    parts: list[RecipePart]
    updated_at: str
    # None: not set up, so the built-in drawing is shown.
    style: Style | None = None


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
