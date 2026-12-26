"""Food Studio: the ingredient library, product recipes, and linked choices."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, Response, status

from app.api.errors import ErrorResponse
from app.db.dependencies import get_d1_database
from app.features.ingredients.models import Ingredient, OptionLink, Recipe, RecipePart
from app.features.ingredients.repository import D1IngredientRepository
from app.features.ingredients.schemas import (
    IngredientInput,
    IngredientPhotoRequest,
    IngredientResponse,
    IngredientUpdateRequest,
    LibraryResponse,
    OptionLinkResponse,
    OptionLinksRequest,
    OptionLinksResponse,
    PhotoIdRequest,
    RecipePartModel,
    RecipeResponse,
    RecipeSaveRequest,
    SetUpRequest,
)
from app.features.ingredients.service import IngredientService
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffUser
from app.storage.media import get_media_storage


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


def get_ingredient_service(request: Request) -> IngredientService:
    return IngredientService(
        D1IngredientRepository(get_d1_database(request)), get_media_storage(request)
    )


Service = Annotated[IngredientService, Depends(get_ingredient_service)]
Admin = Annotated[StaffUser, Depends(require_role("admin"))]

router = APIRouter(
    prefix="/cms/food-studio",
    tags=["cms"],
    dependencies=[Depends(_no_store)],
    responses={
        code: {"model": ErrorResponse}
        for code in (
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
            status.HTTP_404_NOT_FOUND,
            status.HTTP_409_CONFLICT,
            413,
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    },
)


@router.get("", response_model=LibraryResponse, summary="Ingredients, recipes, and linked choices")
async def get_library(_: Admin, service: Service) -> LibraryResponse:
    return LibraryResponse.from_library(
        await service.library(), storage_ready=service.storage_ready
    )


@router.post("/setup", response_model=LibraryResponse, summary="Add everything that is missing")
async def set_up(body: SetUpRequest, user: Admin, service: Service) -> LibraryResponse:
    library = await service.set_up(
        [Ingredient(item.id, item.name, item.kind, item.drawing, "") for item in body.ingredients],
        [Recipe(item.product_id, _parts(item.parts), "") for item in body.recipes],
        [OptionLink(item.option_name, item.ingredient_id) for item in body.links],
        actor_id=user.id,
    )
    return LibraryResponse.from_library(library, storage_ready=service.storage_ready)


@router.post(
    "/ingredients",
    response_model=IngredientResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add an ingredient",
)
async def create_ingredient(
    body: IngredientInput, user: Admin, service: Service
) -> IngredientResponse:
    return IngredientResponse.from_ingredient(
        await service.create(body.name, body.kind, body.drawing, actor_id=user.id)
    )


@router.patch(
    "/ingredients/{ingredient_id}", response_model=IngredientResponse, summary="Edit an ingredient"
)
async def update_ingredient(
    ingredient_id: str, body: IngredientUpdateRequest, user: Admin, service: Service
) -> IngredientResponse:
    return IngredientResponse.from_ingredient(
        await service.update(
            ingredient_id,
            name=body.name,
            kind=body.kind,
            drawing=body.drawing,
            updated_at=body.updated_at,
            actor_id=user.id,
        )
    )


@router.delete(
    "/ingredients/{ingredient_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove an ingredient nothing uses",
)
async def remove_ingredient(
    ingredient_id: str,
    updated_at: Annotated[str, Query(alias="updatedAt")],
    user: Admin,
    service: Service,
) -> None:
    await service.remove(ingredient_id, updated_at, actor_id=user.id)


@router.put(
    "/ingredients/{ingredient_id}/photo",
    response_model=IngredientResponse,
    summary="Upload a draft photo",
)
async def upload_photo(
    ingredient_id: str, body: IngredientPhotoRequest, user: Admin, service: Service
) -> IngredientResponse:
    return IngredientResponse.from_ingredient(
        await service.upload_photo(
            ingredient_id, body.files, body.replaces, ai_made=body.ai_made, actor_id=user.id
        )
    )


@router.post(
    "/ingredients/{ingredient_id}/photo/approve",
    response_model=IngredientResponse,
    summary="Show the draft photo to customers",
)
async def approve_photo(
    ingredient_id: str, body: PhotoIdRequest, user: Admin, service: Service
) -> IngredientResponse:
    return IngredientResponse.from_ingredient(
        await service.approve_photo(ingredient_id, body.photo_id, actor_id=user.id)
    )


@router.delete(
    "/ingredients/{ingredient_id}/photo",
    response_model=IngredientResponse,
    summary="Remove a draft or approved photo",
)
async def remove_photo(
    ingredient_id: str,
    photo_id: Annotated[str, Query(alias="photoId")],
    user: Admin,
    service: Service,
) -> IngredientResponse:
    return IngredientResponse.from_ingredient(
        await service.remove_photo(ingredient_id, photo_id, actor_id=user.id)
    )


@router.put(
    "/recipes/{product_id}", response_model=RecipeResponse, summary="Say what is in a product"
)
async def save_recipe(
    product_id: str, body: RecipeSaveRequest, user: Admin, service: Service
) -> RecipeResponse:
    return RecipeResponse.from_recipe(
        await service.save_recipe(
            product_id, _parts(body.parts), body.replaces, style=body.style, actor_id=user.id
        )
    )


@router.put(
    "/option-links", response_model=OptionLinksResponse, summary="Link choices to ingredients"
)
async def link_options(
    body: OptionLinksRequest, user: Admin, service: Service
) -> OptionLinksResponse:
    links = await service.link_options(
        [(link.option_name, link.ingredient_id) for link in body.links], actor_id=user.id
    )
    return OptionLinksResponse(
        links=[
            OptionLinkResponse(option_name=link.option_name, ingredient_id=link.ingredient_id)
            for link in links
        ]
    )


def _parts(parts: list[RecipePartModel]) -> list[RecipePart]:
    return [RecipePart(**part.model_dump()) for part in parts]
