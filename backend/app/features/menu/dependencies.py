from fastapi import Depends, Request

from app.db.dependencies import get_d1_database
from app.features.menu.ports import MenuRepository
from app.features.menu.repository import D1MenuRepository
from app.features.menu.service import MenuService


def get_menu_repository(request: Request) -> MenuRepository:
    return D1MenuRepository(get_d1_database(request))


def get_menu_service(
    repository: MenuRepository = Depends(get_menu_repository),
) -> MenuService:
    return MenuService(repository)
