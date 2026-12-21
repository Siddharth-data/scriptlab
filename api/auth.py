import os
from uuid import UUID

import httpx
from fastapi import HTTPException, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer


async def current_user(
    credentials: HTTPAuthorizationCredentials | None = Security(HTTPBearer(auto_error=False)),
) -> UUID:
    unauthorized = HTTPException(401, "Invalid or expired session", headers={"WWW-Authenticate": "Bearer"})
    if not credentials or not credentials.credentials.isascii():
        raise unauthorized
    url = os.getenv("SUPABASE_URL", "").rstrip("/")
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY")
    if not url.startswith("https://") or not key:
        raise HTTPException(503, "Configure Supabase Auth on the API")

    # Supabase Auth verifies the JWT against the project's signing keys.
    try:
        async with httpx.AsyncClient(timeout=6) as client:
            response = await client.get(
                f"{url}/auth/v1/user",
                headers={"apikey": key, "Authorization": f"Bearer {credentials.credentials}"},
            )
        if response.status_code in (401, 403):
            raise unauthorized
        response.raise_for_status()
        user = response.json()
        if user["role"] != "authenticated" or user.get("is_anonymous"):
            raise unauthorized
        return UUID(str(user["id"]))
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        raise HTTPException(503, "Authentication service unavailable") from None
