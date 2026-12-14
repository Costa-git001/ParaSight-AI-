"""FastAPI dependencies shared by routers."""
from __future__ import annotations

import hmac
from collections.abc import Iterator

from fastapi import Header, HTTPException, Request
from sqlalchemy.orm import Session


def get_db(request: Request) -> Iterator[Session]:
    yield from request.app.state.db.session()


def require_reviewer(request: Request, x_reviewer_token: str | None = Header(default=None)) -> None:
    """If PARASIGHT_REVIEWER_TOKEN is set, review/delete actions need the matching X-Reviewer-Token header."""
    expected = request.app.state.settings.reviewer_token
    if expected and not (x_reviewer_token and hmac.compare_digest(x_reviewer_token, expected)):
        raise HTTPException(status_code=401, detail="Reviewer token required for this action.")
