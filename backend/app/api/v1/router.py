from fastapi import APIRouter

from app.features.activity.router import router as activity_router
from app.features.catalog_admin.router import router as catalog_admin_router
from app.features.catalog_import.router import router as catalog_import_router
from app.features.customers.router import router as customers_router
from app.features.ingredients.router import router as ingredients_router
from app.features.menu.router import router as menu_router
from app.features.menu_history.router import router as menu_history_router
from app.features.orders.cms_router import router as cms_orders_router
from app.features.orders.router import router as orders_router
from app.features.photos.router import media_router, router as photos_router
from app.features.picture_maker.router import router as picture_maker_router
from app.features.restaurants.router import router as restaurants_router
from app.features.rewards.router import public_router as rewards_router, router as cms_rewards_router
from app.features.shared_choices.router import router as shared_choices_router
from app.features.staff.router import router as staff_router
from app.features.staff_admin.router import router as staff_admin_router

# Feature routers must mount below this versioned prefix. The canonical API
# contract is published in the application OpenAPI document.
api_router = APIRouter(prefix="/api/v1")
api_router.include_router(restaurants_router)
api_router.include_router(menu_router)
api_router.include_router(staff_router)
api_router.include_router(catalog_import_router)
api_router.include_router(customers_router)
api_router.include_router(orders_router)
api_router.include_router(cms_orders_router)
api_router.include_router(catalog_admin_router)
api_router.include_router(shared_choices_router)
api_router.include_router(rewards_router)
api_router.include_router(cms_rewards_router)
api_router.include_router(staff_admin_router)
api_router.include_router(activity_router)
api_router.include_router(menu_history_router)
api_router.include_router(photos_router)
api_router.include_router(media_router)
api_router.include_router(ingredients_router)
api_router.include_router(picture_maker_router)
