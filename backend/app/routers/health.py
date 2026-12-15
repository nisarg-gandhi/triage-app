"""Addresses for the uptime monitor. They are public, so they reveal nothing beyond ok or not ok."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from .. import ai_service, models
from ..database import get_db

router = APIRouter(prefix="/health", include_in_schema=False)


@router.api_route("", methods=["GET", "HEAD"])
def health(db: Session = Depends(get_db)):
    """
    Is the app working, including its database?
    Regular visits also stop Render from sleeping and Supabase from pausing the project,
    which needs a real query and not just a reply.
    """
    try:
        db.execute(select(models.User.id).limit(1))
    except SQLAlchemyError as e:
        print(f"Health check failed: {e}")
        raise HTTPException(status_code=503, detail="Database unavailable")
    return {"status": "ok"}


@router.api_route("/ai", methods=["GET", "HEAD"])
def ai_health():
    """Did the last AI calls work? Never calls Groq itself, because that would use up the daily limit."""
    if not all(ai_service.last_call_ok.values()):
        raise HTTPException(status_code=503, detail="The last AI call failed")
    return {"status": "ok"}
