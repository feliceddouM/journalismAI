from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.schemas import UploadResult, UpsertResult
from backend.csv_parser import parse_multiple_csvs
from backend.crud import bulk_insert_posts, upsert_post

router = APIRouter(prefix="/api/upload", tags=["upload"])


@router.post("/csv", response_model=UploadResult)
async def upload_csvs(
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    """
    Accept one or more LinkedIn per-post CSV files and import them.
    Re-uploading an existing post updates its metrics (upsert).
    """
    file_data = []
    for f in files:
        content = await f.read()
        file_data.append((f.filename or "unknown", content))

    posts, parse_errors = parse_multiple_csvs(file_data)
    inserted, updated, db_errors = bulk_insert_posts(db, posts)

    return UploadResult(
        inserted=inserted,
        updated=updated,
        errors=parse_errors + db_errors,
    )


@router.post("/sync", response_model=UpsertResult)
async def sync_post(post_data: dict, db: Session = Depends(get_db)):
    """
    Called by the Chrome extension to upsert a single post scraped from LinkedIn.
    """
    from datetime import date
    import re

    # Coerce date strings to date objects
    if isinstance(post_data.get("published_at"), str):
        try:
            from pandas import to_datetime
            post_data["published_at"] = to_datetime(post_data["published_at"]).date()
        except Exception:
            return UpsertResult(status="error", error="Invalid published_at date")

    # Coerce numeric fields
    int_fields = ["impressions", "members_reached", "profile_viewers", "follows",
                  "reactions", "comments", "reposts", "saves", "sends"]
    for f in int_fields:
        if f in post_data:
            try:
                post_data[f] = int(str(post_data[f]).replace(",", "").strip())
            except (ValueError, TypeError):
                post_data[f] = 0

    status, error = upsert_post(db, post_data, source="extension")
    return UpsertResult(status=status, error=error)
