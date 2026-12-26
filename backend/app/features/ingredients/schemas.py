from __future__ import annotations

from dataclasses import asdict
from typing import Annotated, Self

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from pydantic.alias_generators import to_camel

from app.features.ingredients.models import (
    Ingredient,
    IngredientPhoto,
    Kind,
    Library,
    PhotoState,
    Place,
    Recipe,
    Size,
    Style,
)
from app.features.photos.models import media_ref
from app.features.photos.schemas import PhotoFileResponse
from app.features.photos.service import MAX_FILES

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Label = Annotated[str, StringConstraints(strip_whitespace=True, max_length=60)]
Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=80)]
GroupTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
OptionName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


class IngredientInput(_ApiModel):
    name: Name
    kind: Kind
    drawing: Slug | None = Field(description="The drawing shown until a photo is approved.")


class IngredientUpdateRequest(IngredientInput):
    updated_at: str


class IngredientPhotoRequest(_ApiModel):
    replaces: str | None = Field(description="ID of the draft being replaced; null for none.")
    files: list[str] = Field(
        min_length=1,
        max_length=MAX_FILES,
        description="The same photo in different widths, each a base64 JPEG, PNG, or WebP.",
    )
    ai_made: bool = Field(default=False, description="Made with AI, not photographed.")


class PhotoIdRequest(_ApiModel):
    photo_id: str


class RecipePartModel(_ApiModel):
    ingredient_id: str | None = None
    option_group: GroupTitle | None = Field(
        default=None,
        description="Title of a question; what the customer chooses there is the part.",
    )
    label: Label = Field(default="", description="Shown in the picture; empty uses the name.")
    place: Place = Field(default="stack", description="In the dish, or served beside it.")
    size: Size = "normal"

    @model_validator(mode="after")
    def _one_kind(self) -> Self:
        if (self.ingredient_id is None) == (self.option_group is None):
            raise ValueError("A part is either an ingredient or a question.")
        return self


class RecipeSaveRequest(_ApiModel):
    replaces: str | None = Field(description="`updatedAt` of the current recipe; null for none.")
    style: Style | None = Field(
        default=None, description="How the dish comes apart; null keeps the built-in drawing."
    )
    parts: list[RecipePartModel] = Field(max_length=30, description="From the bottom to the top.")

    @model_validator(mode="after")
    def _has_layers(self) -> Self:
        if self.style in ("stack", "bowl") and sum(p.place == "stack" for p in self.parts) < 2:
            raise ValueError("A dish that comes apart needs at least two layers.")
        return self


class OptionLinkChange(_ApiModel):
    option_name: OptionName
    ingredient_id: str | None = Field(description="Null takes the link away.")


class OptionLinksRequest(_ApiModel):
    links: list[OptionLinkChange] = Field(min_length=1, max_length=500)


class SetUpIngredient(IngredientInput):
    id: Slug


class SetUpRecipe(_ApiModel):
    product_id: str = Field(min_length=1)
    parts: list[RecipePartModel] = Field(max_length=30)


class SetUpLink(_ApiModel):
    option_name: OptionName
    ingredient_id: str


class SetUpRequest(_ApiModel):
    ingredients: list[SetUpIngredient] = Field(max_length=500)
    recipes: list[SetUpRecipe] = Field(max_length=500)
    links: list[SetUpLink] = Field(max_length=500)


class IngredientPhotoResponse(_ApiModel):
    photo_id: str
    state: PhotoState
    files: list[PhotoFileResponse]
    ai_made: bool

    @classmethod
    def from_photo(cls, photo: IngredientPhoto) -> "IngredientPhotoResponse":
        ref = media_ref(photo.photo_id, "", [asdict(file) for file in photo.files])
        return cls(
            photo_id=photo.photo_id, state=photo.state, files=ref["files"], ai_made=photo.ai_made
        )


class IngredientResponse(_ApiModel):
    id: str
    name: str
    kind: Kind
    drawing: str | None
    updated_at: str
    photos: list[IngredientPhotoResponse]

    @classmethod
    def from_ingredient(cls, ingredient: Ingredient) -> "IngredientResponse":
        return cls(
            id=ingredient.id,
            name=ingredient.name,
            kind=ingredient.kind,
            drawing=ingredient.drawing,
            updated_at=ingredient.updated_at,
            photos=[IngredientPhotoResponse.from_photo(photo) for photo in ingredient.photos],
        )


class RecipeResponse(_ApiModel):
    product_id: str
    style: Style | None
    parts: list[RecipePartModel]
    updated_at: str

    @classmethod
    def from_recipe(cls, recipe: Recipe) -> "RecipeResponse":
        return cls(
            product_id=recipe.product_id,
            style=recipe.style,
            parts=[RecipePartModel(**asdict(part)) for part in recipe.parts],
            updated_at=recipe.updated_at,
        )


class OptionLinkResponse(_ApiModel):
    option_name: str
    ingredient_id: str


class OptionLinksResponse(_ApiModel):
    links: list[OptionLinkResponse]


class LibraryResponse(OptionLinksResponse):
    storage_ready: bool = Field(description="False until image storage is switched on.")
    ingredients: list[IngredientResponse]
    recipes: list[RecipeResponse]

    @classmethod
    def from_library(cls, library: Library, *, storage_ready: bool) -> "LibraryResponse":
        return cls(
            storage_ready=storage_ready,
            ingredients=[IngredientResponse.from_ingredient(item) for item in library.ingredients],
            recipes=[RecipeResponse.from_recipe(item) for item in library.recipes],
            links=[OptionLinkResponse(**asdict(link)) for link in library.links],
        )
