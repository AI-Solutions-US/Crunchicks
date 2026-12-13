from fastapi import APIRouter, Depends, status

from app.api.errors import ErrorResponse
from app.features.menu.dependencies import get_menu_service
from app.features.menu.schemas import (
    ConfigurationCheckRequest,
    ConfigurationCheckResponse,
    MenuResponse,
    ProductDetailResponse,
)
from app.features.menu.service import MenuService

router = APIRouter(tags=["menu"])


@router.get(
    "/restaurants/{restaurant_id}/menu",
    response_model=MenuResponse,
    summary="Get a restaurant menu",
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "Restaurant not found.",
        },
    },
)
async def get_menu(
    restaurant_id: str,
    service: MenuService = Depends(get_menu_service),
) -> MenuResponse:
    return await service.get_menu(restaurant_id)


@router.get(
    "/restaurants/{restaurant_id}/menu/products/{product_id}",
    response_model=ProductDetailResponse,
    summary="Get a menu product",
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "Restaurant or menu product not found.",
        },
    },
)
async def get_menu_product(
    restaurant_id: str,
    product_id: str,
    service: MenuService = Depends(get_menu_service),
) -> ProductDetailResponse:
    return await service.get_product(restaurant_id, product_id)


@router.post(
    "/restaurants/{restaurant_id}/menu/products/{product_id}/configuration-check",
    response_model=ConfigurationCheckResponse,
    summary="Check a product configuration",
    description=(
        "Validates a variant and modifier selections against the restaurant's "
        "published catalog. Returns 200 with `valid` and `issues`; it does not "
        "price the configuration or reserve anything."
    ),
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "Restaurant or menu product not found.",
        },
    },
)
async def check_menu_product_configuration(
    restaurant_id: str,
    product_id: str,
    request: ConfigurationCheckRequest,
    service: MenuService = Depends(get_menu_service),
) -> ConfigurationCheckResponse:
    return await service.check_configuration(restaurant_id, product_id, request)
