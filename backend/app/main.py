from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

import app.models
from app.core.config import settings
from app.core.database import Base, engine, get_db
from app.routers import auth

@asynccontextmanager
async def lifespan(app: FastAPI): 
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)

@app.get("/", tags=["System"])
def root():
    return {
        "app": settings.app_name,
        "environment": settings.environment,
        "status": "running",
    }

@app.get("/health", tags=["System"])
def health_check(db: Session = Depends(get_db)): 
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}