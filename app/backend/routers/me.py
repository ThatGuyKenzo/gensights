from fastapi import APIRouter, Request
from pydantic import BaseModel

router = APIRouter()


class MeOut(BaseModel):
    email: str | None
    username: str | None
    display_name: str | None
    authenticated: bool


@router.get("/me", response_model=MeOut)
async def me(request: Request):
    h = request.headers
    email = h.get("x-forwarded-email")
    username = h.get("x-forwarded-user")
    display = h.get("x-forwarded-preferred-username") or username or email
    return MeOut(
        email=email,
        username=username,
        display_name=display,
        authenticated=bool(email or username),
    )
