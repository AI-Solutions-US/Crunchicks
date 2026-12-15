from fastapi import APIRouter, Depends, Request, Response, status

from app.api.errors import ErrorResponse
from app.api.security import client_ip, reject_cross_site
from app.features.customers.dependencies import (
    SESSION_COOKIE,
    SIGNED_IN_COOKIE,
    current_customer,
    get_customer_service,
)
from app.features.customers.models import Customer, CustomerSession
from app.features.customers.schemas import (
    ChangeCustomerPasswordRequest,
    CustomerResponse,
    CustomerSignInRequest,
    RegisterRequest,
    UpdateProfileRequest,
)
from app.features.customers.service import CustomerService


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


router = APIRouter(
    prefix="/account",
    tags=["account"],
    dependencies=[Depends(reject_cross_site), Depends(_no_store)],
    responses={
        status.HTTP_401_UNAUTHORIZED: {
            "model": ErrorResponse,
            "description": "Not signed in, or the credentials are wrong.",
        },
    },
)


def _signed_in(
    request: Request, response: Response, session: CustomerSession
) -> CustomerResponse:
    for name, value, httponly in (
        (SESSION_COOKIE, session.token, True),
        (SIGNED_IN_COOKIE, "1", False),
    ):
        response.set_cookie(
            name,
            value,
            max_age=session.max_age_seconds,
            path="/",
            httponly=httponly,
            secure=request.app.state.settings.session_cookie_secure,
            samesite="lax",
        )
    return CustomerResponse.from_customer(session.customer)


@router.post(
    "",
    response_model=CustomerResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create an account and sign in",
    responses={status.HTTP_409_CONFLICT: {"model": ErrorResponse}},
)
async def register(
    body: RegisterRequest,
    request: Request,
    response: Response,
    service: CustomerService = Depends(get_customer_service),
) -> CustomerResponse:
    session = await service.register(
        email=body.email,
        password=body.password,
        first_name=body.first_name,
        last_name=body.last_name,
        phone=body.phone,
        client_ip=client_ip(request),
    )
    return _signed_in(request, response, session)


@router.get("", response_model=CustomerResponse, summary="Get the signed-in customer")
async def get_account(
    customer: Customer = Depends(current_customer),
) -> CustomerResponse:
    return CustomerResponse.from_customer(customer)


@router.put("", response_model=CustomerResponse, summary="Update your details")
async def update_account(
    body: UpdateProfileRequest,
    customer: Customer = Depends(current_customer),
    service: CustomerService = Depends(get_customer_service),
) -> CustomerResponse:
    updated = await service.update_profile(
        customer,
        first_name=body.first_name,
        last_name=body.last_name,
        phone=body.phone,
    )
    return CustomerResponse.from_customer(updated)


@router.put(
    "/password",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Change your password",
)
async def change_password(
    body: ChangeCustomerPasswordRequest,
    request: Request,
    customer: Customer = Depends(current_customer),
    service: CustomerService = Depends(get_customer_service),
) -> None:
    await service.change_password(
        customer,
        request.cookies[SESSION_COOKIE],
        current=body.current_password,
        new=body.new_password,
    )


@router.post("/session", response_model=CustomerResponse, summary="Sign in")
async def sign_in(
    body: CustomerSignInRequest,
    request: Request,
    response: Response,
    service: CustomerService = Depends(get_customer_service),
) -> CustomerResponse:
    session = await service.sign_in(body.email, body.password, client_ip(request))
    return _signed_in(request, response, session)


@router.delete("/session", status_code=status.HTTP_204_NO_CONTENT, summary="Sign out")
async def sign_out(
    request: Request,
    response: Response,
    service: CustomerService = Depends(get_customer_service),
) -> None:
    await service.sign_out(request.cookies.get(SESSION_COOKIE))
    response.delete_cookie(SESSION_COOKIE, path="/")
    response.delete_cookie(SIGNED_IN_COOKIE, path="/")
