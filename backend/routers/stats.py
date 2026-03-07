from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from backend.database import get_db
from backend.models import Post
from backend.schemas import StatsSummary

router = APIRouter(prefix="/api/stats", tags=["stats"])

VALID_METRICS = {
    "impressions", "members_reached", "profile_viewers", "follows",
    "reactions", "comments", "reposts", "saves", "sends",
}


@router.get("/summary", response_model=StatsSummary)
def get_summary(db: Session = Depends(get_db)):
    row = db.query(
        func.count(Post.id).label("total_posts"),
        func.coalesce(func.sum(Post.impressions), 0).label("total_impressions"),
        func.coalesce(func.sum(Post.reactions), 0).label("total_reactions"),
        func.coalesce(func.sum(Post.comments), 0).label("total_comments"),
        func.coalesce(func.sum(Post.reposts), 0).label("total_reposts"),
        func.coalesce(func.sum(Post.saves), 0).label("total_saves"),
        func.coalesce(func.sum(Post.sends), 0).label("total_sends"),
        func.coalesce(func.sum(Post.follows), 0).label("total_follows"),
        func.coalesce(func.sum(Post.members_reached), 0).label("total_members_reached"),
        func.coalesce(func.avg(Post.impressions), 0).label("avg_impressions"),
    ).first()

    return StatsSummary(
        total_posts=row.total_posts,
        total_impressions=row.total_impressions,
        total_reactions=row.total_reactions,
        total_comments=row.total_comments,
        total_reposts=row.total_reposts,
        total_saves=row.total_saves,
        total_sends=row.total_sends,
        total_follows=row.total_follows,
        total_members_reached=row.total_members_reached,
        avg_impressions=round(float(row.avg_impressions), 1),
    )


@router.get("/top-posts")
def get_top_posts(
    metric: str = Query("impressions"),
    limit: int = Query(10, le=50),
    db: Session = Depends(get_db),
):
    if metric not in VALID_METRICS:
        metric = "impressions"
    col = getattr(Post, metric)
    posts = (
        db.query(Post)
        .order_by(desc(col))
        .limit(limit)
        .all()
    )
    return [
        {
            "id": p.id,
            "title_excerpt": p.title_excerpt or "",
            "post_url": p.post_url,
            "published_at": p.published_at.isoformat(),
            metric: getattr(p, metric),
        }
        for p in posts
    ]


@router.get("/timeline")
def get_timeline(db: Session = Depends(get_db)):
    posts = db.query(Post).order_by(Post.published_at).all()
    return [
        {
            "id": p.id,
            "published_at": p.published_at.isoformat(),
            "title_excerpt": p.title_excerpt or "",
            "impressions": p.impressions,
            "members_reached": p.members_reached,
            "reactions": p.reactions,
            "comments": p.comments,
            "reposts": p.reposts,
            "saves": p.saves,
            "sends": p.sends,
            "follows": p.follows,
        }
        for p in posts
    ]
