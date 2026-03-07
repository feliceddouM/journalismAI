from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel


class PostBase(BaseModel):
    post_url: Optional[str] = None
    title_excerpt: Optional[str] = None
    published_at: date
    publish_time: Optional[str] = None
    impressions: int = 0
    members_reached: int = 0
    profile_viewers: int = 0
    follows: int = 0
    reactions: int = 0
    comments: int = 0
    reposts: int = 0
    saves: int = 0
    sends: int = 0
    top_job_title: Optional[str] = None
    top_location: Optional[str] = None
    top_industry: Optional[str] = None


class PostCreate(PostBase):
    pass


class PostUpdate(BaseModel):
    post_url: Optional[str] = None
    title_excerpt: Optional[str] = None
    published_at: Optional[date] = None
    publish_time: Optional[str] = None
    impressions: Optional[int] = None
    members_reached: Optional[int] = None
    profile_viewers: Optional[int] = None
    follows: Optional[int] = None
    reactions: Optional[int] = None
    comments: Optional[int] = None
    reposts: Optional[int] = None
    saves: Optional[int] = None
    sends: Optional[int] = None
    top_job_title: Optional[str] = None
    top_location: Optional[str] = None
    top_industry: Optional[str] = None


class PostResponse(PostBase):
    id: int
    source: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class UploadResult(BaseModel):
    inserted: int
    updated: int  # re-synced posts with fresh metrics
    errors: list[str]


class UpsertResult(BaseModel):
    status: str   # 'inserted' | 'updated' | 'error'
    error: Optional[str] = None


class StatsSummary(BaseModel):
    total_posts: int
    total_impressions: int
    total_reactions: int
    total_comments: int
    total_reposts: int
    total_saves: int
    total_sends: int
    total_follows: int
    total_members_reached: int
    avg_impressions: float
