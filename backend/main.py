from fastapi import FastAPI
from backend.database import init_db
from backend.routers import posts, upload, stats

app = FastAPI(title="LinkedIn Stats Tracker", version="1.0.0")


@app.on_event("startup")
def on_startup():
    init_db()


app.include_router(posts.router)
app.include_router(upload.router)
app.include_router(stats.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
