"""CMS endpoints for adding and editing single restaurants, products, and prices.

Admins only. Bulk changes use the CSV import (`/cms/catalog-imports`).
"""

from fastapi import APIRouter, Depends, Request, Response, status

from app.api.errors import ErrorResponse
from app.db.dependencies import get_d1_database
from app.features.catalog_admin.models import PriceSheet
from app.features.catalog_admin.repository import D1CatalogAdminRepository
from app.features.catalog_admin.schemas import (
    CatalogResponse,
    CategoryResponse,
    PricesUpdateRequest,
    ProductCreateRequest,
    ProductOptionsRequest,
    ProductResponse,
    ProductStatusRequest,
    ProductUpdateRequest,
    RestaurantCreateRequest,
    RestaurantListResponse,
    RestaurantPricesResponse,
    RestaurantResponse,
    RestaurantUpdateRequest,
)
from app.features.catalog_admin.service import CatalogAdminService
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffUser


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


def get_catalog_admin_service(request: Request) -> CatalogAdminService:
    return CatalogAdminService(D1CatalogAdminRepository(get_d1_database(request)))


_ERRORS = {
    status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse},
    status.HTTP_403_FORBIDDEN: {"model": ErrorResponse},
    status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
    status.HTTP_409_CONFLICT: {"model": ErrorResponse},
}

router = APIRouter(
    prefix="/cms",
    tags=["cms"],
    dependencies=[Depends(_no_store)],
    responses=_ERRORS,
)
admin = require_role("admin")


def _prices(sheet: PriceSheet) -> RestaurantPricesResponse:
    return RestaurantPricesResponse.build(
        sheet.restaurant, sheet.release.id, sheet.products, sheet.prices
    )


@router.get("/catalog", response_model=CatalogResponse, summary="The current menu, hidden products included")
async def get_catalog(
    _: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> CatalogResponse:
    release, products = await service.catalog()
    return CatalogResponse(
        release_id=release.id,
        categories=[
            CategoryResponse(id=category["id"], name=category["name"])
            for category in sorted(
                release.categories, key=lambda category: category.get("displayOrder", 0)
            )
        ],
        products=[ProductResponse.from_product(product) for product in products],
    )


@router.post(
    "/products",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a product to the current menu",
)
async def create_product(
    body: ProductCreateRequest,
    user: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> ProductResponse:
    return ProductResponse.from_product(await service.create_product(body, actor_id=user.id))


@router.put(
    "/products/{product_id}",
    response_model=ProductResponse,
    summary="Edit a product's details and variants",
)
async def update_product(
    product_id: str,
    body: ProductUpdateRequest,
    user: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> ProductResponse:
    product = await service.update_product(product_id, body, actor_id=user.id)
    return ProductResponse.from_product(product)


@router.put(
    "/products/{product_id}/status",
    response_model=ProductResponse,
    summary="Hide a product from the storefront, or show it again",
)
async def set_product_status(
    product_id: str,
    body: ProductStatusRequest,
    user: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> ProductResponse:
    product = await service.set_product_status(product_id, body, actor_id=user.id)
    return ProductResponse.from_product(product)


@router.put(
    "/products/{product_id}/options",
    response_model=ProductResponse,
    summary="Replace a product's option groups and choices",
)
async def set_product_options(
    product_id: str,
    body: ProductOptionsRequest,
    user: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> ProductResponse:
    product = await service.set_product_options(product_id, body, actor_id=user.id)
    return ProductResponse.from_product(product)


@router.get(
    "/restaurants",
    response_model=RestaurantListResponse,
    summary="Every restaurant with its editable details",
)
async def list_restaurants(
    _: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> RestaurantListResponse:
    return RestaurantListResponse(
        items=[RestaurantResponse.from_restaurant(r) for r in await service.restaurants()]
    )


@router.post(
    "/restaurants",
    response_model=RestaurantResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a restaurant, optionally copying another restaurant's menu",
)
async def create_restaurant(
    body: RestaurantCreateRequest,
    user: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> RestaurantResponse:
    restaurant = await service.create_restaurant(body, actor_id=user.id)
    return RestaurantResponse.from_restaurant(restaurant)


@router.get(
    "/restaurants/{restaurant_id}",
    response_model=RestaurantResponse,
    summary="A restaurant's editable details",
)
async def get_restaurant(
    restaurant_id: str,
    _: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> RestaurantResponse:
    return RestaurantResponse.from_restaurant(await service.restaurant(restaurant_id))


@router.put(
    "/restaurants/{restaurant_id}",
    response_model=RestaurantResponse,
    summary="Edit a restaurant's details",
)
async def update_restaurant(
    restaurant_id: str,
    body: RestaurantUpdateRequest,
    user: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> RestaurantResponse:
    restaurant = await service.update_restaurant(restaurant_id, body, actor_id=user.id)
    return RestaurantResponse.from_restaurant(restaurant)


@router.get(
    "/restaurants/{restaurant_id}/prices",
    response_model=RestaurantPricesResponse,
    summary="Price and availability of every variant at one restaurant",
)
async def get_prices(
    restaurant_id: str,
    _: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> RestaurantPricesResponse:
    return _prices(await service.prices(restaurant_id))


@router.put(
    "/restaurants/{restaurant_id}/prices",
    response_model=RestaurantPricesResponse,
    summary="Set prices and availability at one restaurant, or at all of them",
)
async def set_prices(
    restaurant_id: str,
    body: PricesUpdateRequest,
    user: StaffUser = Depends(admin),
    service: CatalogAdminService = Depends(get_catalog_admin_service),
) -> RestaurantPricesResponse:
    return _prices(await service.set_prices(restaurant_id, body, actor_id=user.id))
