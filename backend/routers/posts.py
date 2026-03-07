from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.database import get_db
from backend import crud, schemas

router = APIRouter(prefix="/api/posts", tags=["posts"])


@router.get("", response_model=list[schemas.PostResponse])
def list_posts(
    sort_by: str = Query("published_at"),
    order: str = Query("desc"),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    limit: int = Query(200, le=500),
    offset: int = Query(0),
    db: Session = Depends(get_db),
):
    return crud.get_posts(db, sort_by, order, start_date, end_date, limit, offset)


@router.post("", response_model=schemas.PostResponse, status_code=201)
def create_post(data: schemas.PostCreate, db: Session = Depends(get_db)):
    return crud.create_post(db, data)


@router.get("/{post_id}", response_model=schemas.PostResponse)
def get_post(post_id: int, db: Session = Depends(get_db)):
    post = crud.get_post(db, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


@router.put("/{post_id}", response_model=schemas.PostResponse)
def update_post(post_id: int, data: schemas.PostUpdate, db: Session = Depends(get_db)):
    post = crud.update_post(db, post_id, data)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


@router.delete("/{post_id}", status_code=204)
def delete_post(post_id: int, db: Session = Depends(get_db)):
    if not crud.delete_post(db, post_id):
        raise HTTPException(status_code=404, detail="Post not found")
