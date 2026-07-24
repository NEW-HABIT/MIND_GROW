"""
MindGrow — Parent Bridge Router (Neon DB Edition)
"""

from datetime import date
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from loguru import logger

from database import get_db
from models.database import Profile, ParentChildLink, PhysicalBuild, ChildQuest, ParentPrompt
from schemas import ParentPromptOut, MissionLogRequest, ChildActivitySummary, ProfileOut, BuildOut
from ml_pipeline.gemini_vision import generate_parent_prompts
from utils.auth import get_current_user, require_parent

router = APIRouter()


@router.get("/children")
async def get_linked_children(
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_parent),
):
    """Return all children linked to the authenticated parent."""
    result = await db.execute(
        select(Profile)
        .join(ParentChildLink, ParentChildLink.child_id == Profile.id)
        .where(ParentChildLink.parent_id == current_user.id)
    )
    children = result.scalars().all()
    return {"children": [
        {"id": str(c.id), "display_name": c.display_name, "avatar_url": c.avatar_url, "role": c.role}
        for c in children
    ]}


@router.get("/activity/{child_id}")
async def get_child_activity(
    child_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_parent),
):
    """Full activity summary for a linked child."""
    # Verify parent owns this child link
    link = await db.execute(
        select(ParentChildLink)
        .where(ParentChildLink.parent_id == current_user.id)
        .where(ParentChildLink.child_id == child_id)
    )
    if not link.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="You are not linked to this child.")

    child_result = await db.execute(select(Profile).where(Profile.id == child_id))
    child = child_result.scalar_one_or_none()

    # Total builds
    total_builds = (await db.execute(
        select(func.count()).select_from(PhysicalBuild).where(PhysicalBuild.child_id == child_id)
    )).scalar()

    # Quests completed
    quests_completed = (await db.execute(
        select(func.count()).select_from(ChildQuest)
        .where(ChildQuest.child_id == child_id)
        .where(ChildQuest.status == "completed")
    )).scalar()

    # Recent builds
    recent = (await db.execute(
        select(PhysicalBuild)
        .where(PhysicalBuild.child_id == child_id)
        .order_by(desc(PhysicalBuild.created_at))
        .limit(5)
    )).scalars().all()

    # Unread prompts
    unread = (await db.execute(
        select(func.count()).select_from(ParentPrompt)
        .where(ParentPrompt.parent_id == current_user.id)
        .where(ParentPrompt.child_id == child_id)
        .where(ParentPrompt.is_read == False)
    )).scalar()

    return {
        "child": {"id": str(child.id), "display_name": child.display_name, "role": child.role},
        "total_builds": total_builds,
        "quests_completed": quests_completed,
        "last_active": recent[0].created_at.isoformat() if recent else None,
        "recent_builds": [
            {"id": str(b.id), "image_url": b.image_url, "subject": b.subject,
             "echo_reaction": b.echo_reaction, "created_at": b.created_at.isoformat()}
            for b in recent
        ],
        "unread_prompts": unread,
    }


@router.get("/prompts")
async def get_daily_prompts(
    child_id: str = None,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_parent),
):
    """Fetch today's AI dinner-table prompts for the parent."""
    q = select(ParentPrompt).where(
        ParentPrompt.parent_id == current_user.id,
        ParentPrompt.date == date.today(),
    ).order_by(desc(ParentPrompt.created_at))
    if child_id:
        q = q.where(ParentPrompt.child_id == child_id)
    result = await db.execute(q)
    prompts = result.scalars().all()
    return [
        {
            "id": str(p.id), "child_id": str(p.child_id) if p.child_id else None,
            "build_id": str(p.build_id) if p.build_id else None,
            "prompt_text": p.prompt_text, "mission_text": p.mission_text,
            "date": str(p.date), "is_read": p.is_read,
        }
        for p in prompts
    ]


@router.post("/prompts/generate/{child_id}")
async def generate_todays_prompts(
    child_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_parent),
):
    """Generate AI dinner-table prompts from today's builds."""
    today = date.today()
    builds_result = await db.execute(
        select(PhysicalBuild)
        .where(PhysicalBuild.child_id == child_id)
        .where(func.date(PhysicalBuild.created_at) == today)
    )
    builds = builds_result.scalars().all()

    if not builds:
        return {"message": "No builds today yet — prompts generated after first scan!"}

    build_dicts = [
        {"id": str(b.id), "subject": b.subject, "echo_reaction": b.echo_reaction,
         "detected_objects": b.detected_objects}
        for b in builds
    ]
    prompts = await generate_parent_prompts(builds=build_dicts, child_id=child_id)

    # Only insert if none exist today
    existing = (await db.execute(
        select(func.count()).select_from(ParentPrompt)
        .where(ParentPrompt.parent_id == current_user.id)
        .where(ParentPrompt.child_id == child_id)
        .where(ParentPrompt.date == today)
    )).scalar()

    if existing == 0:
        for p in prompts:
            db.add(ParentPrompt(
                parent_id  =current_user.id,
                child_id   =child_id,
                build_id   =p.get("build_id"),
                prompt_text=p["prompt_text"],
                mission_text=p.get("mission_text"),
                date       =today,
            ))
        await db.commit()

    return {"message": f"Generated {len(prompts)} prompts.", "prompts": prompts}


@router.patch("/prompts/{prompt_id}/read")
async def mark_prompt_read(prompt_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ParentPrompt).where(ParentPrompt.id == prompt_id))
    prompt = result.scalar_one_or_none()
    if prompt:
        prompt.is_read = True
        await db.commit()
    return {"message": "Marked as read."}


@router.post("/mission")
async def log_mission(payload: MissionLogRequest):
    logger.info(f"Mission logged for child {payload.child_id}: {payload.mission_description}")
    return {"message": "Mission logged!", "xp_bonus": 200 if payload.completed else 0}
