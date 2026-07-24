"""
MindGrow — Backend Entry Point (Neon DB Edition)
"""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from loguru import logger

from config import get_settings
from database import engine
from models.database import Base

# Routers
from routers.auth import router as auth_router
from routers.scan import router as scan_router
from routers.echo import router as echo_router
from routers.parent import router as parent_router
from routers.quests import router as quests_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure local upload directory exists
    os.makedirs(settings.storage_path, exist_ok=True)
    os.makedirs(os.path.join(settings.storage_path, "builds"), exist_ok=True)

    # Initialize Database Tables
    logger.info("Connecting to Neon DB and initializing tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables initialized.")

    yield
    # Shutdown
    await engine.dispose()
    logger.info("Database connection closed.")


app = FastAPI(
    title="MindGrow API",
    description="Physical-Digital AI Learning Engine Backend",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve local uploads
os.makedirs(settings.storage_path, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.storage_path), name="uploads")

# ── Routers ───────────────────────────────────────────────────
app.include_router(auth_router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(scan_router, prefix="/api/v1/scan", tags=["Spatial Sync"])
app.include_router(echo_router, prefix="/api/v1/echo", tags=["Echo AI"])
app.include_router(parent_router, prefix="/api/v1/parent", tags=["Parent Bridge"])
app.include_router(quests_router, prefix="/api/v1/quests", tags=["Quests"])


@app.get("/health", tags=["System"])
async def health_check():
    return {"status": "ok", "environment": settings.app_env, "db": "Neon PostgreSQL connected"}
