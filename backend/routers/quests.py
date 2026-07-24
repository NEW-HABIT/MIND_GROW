"""
MindGrow — Quests Router (Neon DB Edition)
"""

import uuid
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from loguru import logger

from database import get_db
from models.database import Quest, ChildQuest, PhysicalBuild, Profile
from schemas import QuestCompletionRequest, QuestCompletionResponse
from utils.auth import get_current_user, require_child

router = APIRouter()


@router.get("/active/{child_id}")
async def get_active_quests(
    child_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user),
):
    """Get active/assigned quests for a child."""
    result = await db.execute(
        select(ChildQuest, Quest)
        .join(Quest, ChildQuest.quest_id == Quest.id)
        .where(ChildQuest.child_id == child_id)
        .where(ChildQuest.status.in_(["assigned", "in_progress"]))
    )
    quests = []
    for cq, q in result.all():
        quests.append({
            "status": cq.status,
            "quests": {
                "id": str(q.id),
                "title": q.title,
                "description": q.description,
                "subject": q.subject,
                "difficulty": q.difficulty,
                "xp_reward": q.xp_reward,
            }
        })
    return quests


@router.get("/completed/{child_id}")
async def get_completed_quests(
    child_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user),
):
    """Get completed quests for a child."""
    result = await db.execute(
        select(ChildQuest, Quest)
        .join(Quest, ChildQuest.quest_id == Quest.id)
        .where(ChildQuest.child_id == child_id)
        .where(ChildQuest.status == "completed")
    )
    quests = []
    for cq, q in result.all():
        quests.append({
            "status": cq.status,
            "build_id": str(cq.build_id) if cq.build_id else None,
            "quests": {
                "id": str(q.id),
                "title": q.title,
                "subject": q.subject,
                "difficulty": q.difficulty,
                "xp_reward": q.xp_reward,
            }
        })
    return quests


@router.post("/assign/{child_id}/{quest_id}")
async def assign_quest(
    child_id: str, quest_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(get_current_user),
):
    """Assign or start a quest for a child."""
    existing = await db.execute(
        select(ChildQuest)
        .where(ChildQuest.child_id == child_id)
        .where(ChildQuest.quest_id == quest_id)
    )
    cq = existing.scalar_one_or_none()

    if cq:
        cq.status = "in_progress"
    else:
        cq = ChildQuest(child_id=uuid.UUID(child_id), quest_id=uuid.UUID(quest_id), status="in_progress")
        db.add(cq)

    await db.commit()
    return {"message": "Quest started!"}


@router.post("/complete", response_model=QuestCompletionResponse)
async def complete_quest(
    payload: QuestCompletionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: Profile = Depends(require_child),
):
    """Mark a quest as completed using a physical build."""
    result = await db.execute(
        select(ChildQuest)
        .where(ChildQuest.child_id == current_user.id)
        .where(ChildQuest.quest_id == payload.quest_id)
    )
    cq = result.scalar_one_or_none()
    if not cq:
        raise HTTPException(status_code=404, detail="Quest not found for this child.")

    quest_res = await db.execute(select(Quest).where(Quest.id == payload.quest_id))
    quest = quest_res.scalar_one_or_none()

    cq.status = "completed"
    cq.build_id = uuid.UUID(payload.build_id)

    # Update build's quest ID
    build_res = await db.execute(select(PhysicalBuild).where(PhysicalBuild.id == payload.build_id))
    build = build_res.scalar_one_or_none()
    if build:
        build.quest_id = quest.id

    await db.commit()
    logger.info(f"Quest {quest.id} completed by {current_user.id} with build {build.id if build else 'None'}")

    return QuestCompletionResponse(
        message=f"You completed: {quest.title if quest else 'Quest'}!",
        xp_earned=quest.xp_reward if quest else 100
    )
