from fastapi import APIRouter, Depends, Request, status

from app.api.errors import ErrorResponse
from app.db.dependencies import get_d1_database
from app.features.catalog_import.models import ImportFiles
from app.features.catalog_import.ports import CatalogImportRepository
from app.features.catalog_import.repository import D1CatalogImportRepository
from app.features.catalog_import.schemas import (
    CatalogImportRequest,
    CatalogImportResponse,
)
from app.features.catalog_import.service import CatalogImportService
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffUser

router = APIRouter(prefix="/cms/catalog-imports", tags=["cms"])


def get_catalog_import_repository(request: Request) -> CatalogImportRepository:
    return D1CatalogImportRepository(get_d1_database(request))


@router.post(
    "",
    response_model=CatalogImportResponse,
    summary="Check or import restaurants and menus from CSV",
    description=(
        "Admins only. Checks the files and reports every problem. With "
        "`dryRun: false` and no errors, it replaces the data in one atomic step."
    ),
    responses={
        status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse},
        status.HTTP_403_FORBIDDEN: {"model": ErrorResponse},
    },
)
async def import_catalog(
    body: CatalogImportRequest,
    user: StaffUser = Depends(require_role("admin")),
    repository: CatalogImportRepository = Depends(get_catalog_import_repository),
) -> CatalogImportResponse:
    report = await CatalogImportService(repository).run(
        ImportFiles(
            restaurants=body.restaurants_csv,
            menu=body.menu_csv,
            modifiers=body.modifiers_csv,
        ),
        remove_missing_restaurants=body.remove_missing_restaurants,
        dry_run=body.dry_run,
        actor_id=user.id,
    )
    return CatalogImportResponse.from_report(report)
