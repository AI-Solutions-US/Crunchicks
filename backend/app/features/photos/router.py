"""Photos of products and categories: admin upload, and public image files."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, Response, status

from app.api.errors import ErrorResponse
from app.db.dependencies import get_d1_database
from app.features.photos.models import TargetType
from app.features.photos.repository import D1PhotoRepository
from app.features.photos.schemas import (
    PhotoDescribeRequest,
    PhotoListResponse,
    PhotoResponse,
    PhotoSaveRequest,
)
from app.features.photos.service import PhotoService
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffUser
from app.storage.media import get_media_storage


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


def get_photo_service(request: Request) -> PhotoService:
    return PhotoService(
        D1PhotoRepository(get_d1_database(request)), get_media_storage(request)
    )


_ERRORS = {
    code: {"model": ErrorResponse}
    for code in (
        status.HTTP_401_UNAUTHORIZED,
        status.HTTP_403_FORBIDDEN,
        status.HTTP_404_NOT_FOUND,
        status.HTTP_409_CONFLICT,
        413,
        status.HTTP_503_SERVICE_UNAVAILABLE,
    )
}

router = APIRouter(
    prefix="/cms/photos", tags=["cms"], dependencies=[Depends(_no_store)], responses=_ERRORS
)
media_router = APIRouter(prefix="/media", tags=["menu"])
admin = require_role("admin")


@router.get("", response_model=PhotoListResponse, summary="Every product and category photo")
async def list_photos(
    _: StaffUser = Depends(admin),
    service: PhotoService = Depends(get_photo_service),
) -> PhotoListResponse:
    photos = await service.list_photos()
    return PhotoListResponse(
        storage_ready=service.storage_ready,
        items=[PhotoResponse.from_photo(photo) for photo in photos],
    )


@router.put(
    "/{target_type}/{target_id}", response_model=PhotoResponse, summary="Add or replace a photo"
)
async def save_photo(
    target_type: TargetType,
    target_id: str,
    body: PhotoSaveRequest,
    user: StaffUser = Depends(admin),
    service: PhotoService = Depends(get_photo_service),
) -> PhotoResponse:
    photo = await service.save(
        target_type,
        target_id,
        encoded_files=body.files,
        alt_text=body.alt_text,
        replaces=body.replaces,
        ai_made=body.ai_made,
        actor_id=user.id,
    )
    return PhotoResponse.from_photo(photo)


@router.patch(
    "/{target_type}/{target_id}", response_model=PhotoResponse, summary="Change the description"
)
async def describe_photo(
    target_type: TargetType,
    target_id: str,
    body: PhotoDescribeRequest,
    user: StaffUser = Depends(admin),
    service: PhotoService = Depends(get_photo_service),
) -> PhotoResponse:
    photo = await service.describe(
        target_type, target_id, body.photo_id, body.alt_text, user.id
    )
    return PhotoResponse.from_photo(photo)


@router.delete(
    "/{target_type}/{target_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Remove a photo"
)
async def remove_photo(
    target_type: TargetType,
    target_id: str,
    photo_id: Annotated[str, Query(alias="photoId")],
    user: StaffUser = Depends(admin),
    service: PhotoService = Depends(get_photo_service),
) -> None:
    await service.remove(target_type, target_id, photo_id, user.id)


@media_router.get(
    "/{photo_id}/{name}",
    response_class=Response,
    summary="An image file",
    responses={404: {"model": ErrorResponse}, 503: {"model": ErrorResponse}},
)
async def get_media_file(
    photo_id: str,
    name: str,
    service: PhotoService = Depends(get_photo_service),
) -> Response:
    data, content_type = await service.read_file(photo_id, name)
    return Response(
        data,
        media_type=content_type,
        headers={
            # A replaced photo gets a new address, so a copy never goes stale.
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'",
        },
    )
