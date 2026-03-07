from datetime import date
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc
from backend.models import Post
from backend.schemas import PostCreate, PostUpdate

SORTABLE_FIELDS = {
    "published_at", "impressions", "members_reached", "profile_viewers",
    "follows", "reactions", "comments", "reposts", "saves", "sends",
}


def get_posts(
    db: Session,
    sort_by: str = "published_at",
    order: str = "desc",
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    limit: int = 100,
    offset: int = 0,
) -> list[Post]:
    if sort_by not in SORTABLE_FIELDS:
        sort_by = "published_at"
    col = getattr(Post, sort_by)
    direction = desc(col) if order == "desc" else asc(col)
    q = db.query(Post)
    if start_date:
        q = q.filter(Post.published_at >= start_date)
    if end_date:
        q = q.filter(Post.published_at <= end_date)
    return q.order_by(direction).offset(offset).limit(limit).all()


def get_post(db: Session, post_id: int) -> Optional[Post]:
    return db.query(Post).filter(Post.id == post_id).first()


def create_post(db: Session, data: PostCreate) -> Post:
    post = Post(**data.model_dump(), source="manual")
    db.add(post)
    db.commit()
    db.refresh(post)
    return post


def update_post(db: Session, post_id: int, data: PostUpdate) -> Optional[Post]:
    post = get_post(db, post_id)
    if not post:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(post, field, value)
    db.commit()
    db.refresh(post)
    return post


def delete_post(db: Session, post_id: int) -> bool:
    post = get_post(db, post_id)
    if not post:
        return False
    db.delete(post)
    db.commit()
    return True


METRIC_FIELDS = [
    "impressions", "members_reached", "profile_viewers", "follows",
    "reactions", "comments", "reposts", "saves", "sends",
    "top_job_title", "top_location", "top_industry",
    "title_excerpt", "publish_time", "published_at",
]


def upsert_post(db: Session, data: dict, source: str = "csv") -> tuple[str, Optional[str]]:
    """Insert or update a post by post_url. Returns ('inserted'|'updated', error)."""
    try:
        post_url = data.get("post_url")
        existing = db.query(Post).filter(Post.post_url == post_url).first() if post_url else None
        if existing:
            for field in METRIC_FIELDS:
                if field in data and data[field] is not None:
                    setattr(existing, field, data[field])
            existing.source = source
            db.commit()
            return "updated", None
        else:
            post = Post(**data, source=source)
            db.add(post)
            db.commit()
            return "inserted", None
    except Exception as e:
        db.rollback()
        return "error", str(e)


def bulk_insert_posts(db: Session, posts_data: list[dict], source: str = "csv") -> tuple[int, int, list[str]]:
    inserted = 0
    updated = 0
    errors = []
    for data in posts_data:
        status, err = upsert_post(db, data, source)
        if status == "inserted":
            inserted += 1
        elif status == "updated":
            updated += 1
        else:
            errors.append(err)
    # Return updated count as "skipped" field for backwards compat with UploadResult schema
    return inserted, updated, errors
