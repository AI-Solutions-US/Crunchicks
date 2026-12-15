from __future__ import annotations

from fastapi import Depends, Request

from app.api.security import reject_cross_site
from app.core.auth import NotSignedInError
from app.db.dependencies import get_d1_database
from app.features.customers.models import Customer
from app.features.customers.ports import CustomerRepository
from app.features.customers.repository import D1CustomerRepository
from app.features.customers.service import CustomerService

SESSION_COOKIE = "crunchicks_session"
# Readable by scripts and carries no secret: it only tells the storefront that
# asking for the account is worthwhile, so guests cause no extra requests.
SIGNED_IN_COOKIE = "crunchicks_signed_in"


def get_customer_repository(request: Request) -> CustomerRepository:
    return D1CustomerRepository(get_d1_database(request))


def get_customer_service(
    repository: CustomerRepository = Depends(get_customer_repository),
) -> CustomerService:
    return CustomerService(repository)


async def current_customer(
    request: Request,
    service: CustomerService = Depends(get_customer_service),
) -> Customer:
    """Require a signed-in customer."""

    reject_cross_site(request)
    return await service.authenticate(request.cookies.get(SESSION_COOKIE))


async def optional_customer(
    request: Request,
    service: CustomerService = Depends(get_customer_service),
) -> Customer | None:
    """The signed-in customer, or None for a guest."""

    reject_cross_site(request)
    try:
        return await service.authenticate(request.cookies.get(SESSION_COOKIE))
    except NotSignedInError:
        return None
