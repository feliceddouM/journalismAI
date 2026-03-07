from sqlalchemy import Column, Integer, Float, String, Date, DateTime, UniqueConstraint
from sqlalchemy.sql import func
from backend.database import Base


class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    post_url = Column(String, nullable=True)
    title_excerpt = Column(String, nullable=True)  # user-supplied label/title
    published_at = Column(Date, nullable=False)
    publish_time = Column(String, nullable=True)   # e.g. "1:35 PM"

    # Core performance metrics (from LinkedIn per-post CSV)
    impressions = Column(Integer, default=0)
    members_reached = Column(Integer, default=0)
    profile_viewers = Column(Integer, default=0)
    follows = Column(Integer, default=0)           # "Followers gained from this post"
    reactions = Column(Integer, default=0)
    comments = Column(Integer, default=0)
    reposts = Column(Integer, default=0)
    saves = Column(Integer, default=0)
    sends = Column(Integer, default=0)             # "Sends on LinkedIn"

    # Audience highlights (optional, from CSV)
    top_job_title = Column(String, nullable=True)
    top_location = Column(String, nullable=True)
    top_industry = Column(String, nullable=True)

    source = Column(String, default="manual")      # 'csv' or 'manual'
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("post_url", name="uq_post_url"),
    )
