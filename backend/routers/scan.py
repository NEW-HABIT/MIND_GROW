"""
MindGrow — Spatial Sync (Scan) Router (Neon DB Edition)
"""

import os
import uuid
import aiofiles
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from loguru import logger

from database import get_db
from models.database import PhysicalBuild, Profile
from schemas import BuildScanResponse, BuildOut
from ml_pipeline.cnn_processor import analyse_image
from ml_pipeline.gemini_vision import generate_echo_reaction
from utils.auth import get_current_user
from config import get_settings

router = APIRouter()
settings = get_settings()


async def _save_image_locally(image_bytes: bytes, child_id: str) -> str:
    """Save upload to local storage; return public URL."""
    folder = os.path.join(settings.storage_path, "builds", child_id)
    os.makedirs(folder, exist_ok=True)
    filename = f"{uuid.uuid4()}.jpg"
    filepath = os.path.join(folder, filename)
    async with aiofiles.open(filepath, "wb") as f:
        await f.write(image_bytes)
    return f"{settings.storage_base_url}/builds/{child_id}/{filename}"


@router.post("/upload", response_model=BuildScanResponse)
async def upload_scan(
    image: UploadFile = File(...),
    child_id: str = Form(...),
    quest_id: str = Form(None),
    subject: str = Form("creative"),
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user),
):
    """
    Receive a camera frame → run CNN pipeline → save build → return analysis.
    """
    try:
        image_bytes = await image.read()
        image_url   = await _save_image_locally(image_bytes, child_id)

        # CNN pipeline
        analysis        = await analyse_image(image_bytes)
        detected_objects= analysis["detected_objects"]
        traits          = analysis["traits"]

        # Gemini Vision → Echo reaction
        echo_reaction = await generate_echo_reaction(
            image_bytes=image_bytes,
            detected_objects=detected_objects,
            traits=traits,
            subject=subject,
        )

        # Persist build
        build = PhysicalBuild(
            child_id        =uuid.UUID(child_id),
            quest_id        =uuid.UUID(quest_id) if quest_id else None,
            image_url       =image_url,
            detected_objects=detected_objects,
            traits          =traits.model_dump(),
            echo_reaction   =echo_reaction,
            subject         =subject,
        )
        db.add(build)
        await db.commit()
        await db.refresh(build)

        xp_earned = int(traits.complexity_score * 100) + int(traits.stability_score * 50)
        logger.info(f"Build saved: {build.id} | child: {child_id} | XP: {xp_earned}")

        return BuildScanResponse(
            build_id=str(build.id),
            image_url=image_url,
            detected_objects=detected_objects,
            traits=traits,
            echo_reaction=echo_reaction,
            xp_earned=xp_earned,
        )

    except Exception as e:
        logger.error(f"Scan upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Scan failed: {str(e)}")


@router.get("/asset/{build_id}", response_model=BuildOut)
async def get_build(build_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(PhysicalBuild).where(PhysicalBuild.id == build_id))
    build  = result.scalar_one_or_none()
    if not build:
        raise HTTPException(status_code=404, detail="Build not found.")
    return build


@router.get("/history/{child_id}")
async def get_child_builds(child_id: str, limit: int = 20, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(PhysicalBuild)
        .where(PhysicalBuild.child_id == child_id)
        .order_by(desc(PhysicalBuild.created_at))
        .limit(limit)
    )
    builds = result.scalars().all()
    return {"builds": [
        {
            "id": str(b.id), "image_url": b.image_url, "subject": b.subject,
            "echo_reaction": b.echo_reaction, "created_at": b.created_at.isoformat(),
            "traits": b.traits, "detected_objects": b.detected_objects,
        } for b in builds
    ]}
