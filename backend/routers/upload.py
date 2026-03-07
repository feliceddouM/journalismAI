from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.schemas import UploadResult
from backend.csv_parser import parse_multiple_csvs
from backend.crud import bulk_insert_posts

router = APIRouter(prefix="/api/upload", tags=["upload"])


@router.post("/csv", response_model=UploadResult)
async def upload_csvs(
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    """
    Accept one or more LinkedIn per-post CSV files and import them.
    Each file is the individual CSV exported from a LinkedIn post's analytics.
    """
    file_data = []
    for f in files:
        content = await f.read()
        file_data.append((f.filename or "unknown", content))

    posts, parse_errors = parse_multiple_csvs(file_data)
    inserted, skipped, db_errors = bulk_insert_posts(db, posts)

    return UploadResult(
        inserted=inserted,
        skipped=skipped,
        errors=parse_errors + db_errors,
    )
