"""
MindGrow — SQLAlchemy ORM Models (Neon PostgreSQL)
"""

import uuid
from datetime import datetime, date
from sqlalchemy import (
    Column, String, Text, Boolean, Integer, Float,
    DateTime, Date, ForeignKey, UniqueConstraint, CheckConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from database import Base


# ── Profiles (Parent + Child) ─────────────────────────────────

class Profile(Base):
    __tablename__ = "profiles"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email        = Column(String(255), unique=True, nullable=False, index=True)
    password_hash= Column(String(255), nullable=False)
    role         = Column(String(10), nullable=False)   # 'parent' | 'child'
    display_name = Column(String(100), nullable=False)
    avatar_url   = Column(Text, nullable=True)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        CheckConstraint("role IN ('parent', 'child')", name="ck_profiles_role"),
    )

    # Relationships
    builds       = relationship("PhysicalBuild", back_populates="child", foreign_keys="PhysicalBuild.child_id")
    child_quests = relationship("ChildQuest", back_populates="child")
    ai_logs      = relationship("AIInteractionLog", back_populates="child")
    parent_links = relationship("ParentChildLink", back_populates="parent", foreign_keys="ParentChildLink.parent_id")
    child_links  = relationship("ParentChildLink", back_populates="child_profile", foreign_keys="ParentChildLink.child_id")
    parent_prompts_sent = relationship("ParentPrompt", back_populates="parent", foreign_keys="ParentPrompt.parent_id")


# ── Parent–Child Links ────────────────────────────────────────

class ParentChildLink(Base):
    __tablename__ = "parent_child_links"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    parent_id  = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    child_id   = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    linked_at  = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (UniqueConstraint("parent_id", "child_id"),)

    parent       = relationship("Profile", back_populates="parent_links", foreign_keys=[parent_id])
    child_profile= relationship("Profile", back_populates="child_links", foreign_keys=[child_id])


# ── Quests ────────────────────────────────────────────────────

class Quest(Base):
    __tablename__ = "quests"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title       = Column(String(200), nullable=False)
    description = Column(Text)
    subject     = Column(String(20), nullable=False)
    difficulty  = Column(Integer, nullable=False)
    xp_reward   = Column(Integer, default=100)
    is_active   = Column(Boolean, default=True)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        CheckConstraint("subject IN ('physics','math','logic','creative')", name="ck_quests_subject"),
        CheckConstraint("difficulty BETWEEN 1 AND 5", name="ck_quests_difficulty"),
    )

    child_quests = relationship("ChildQuest", back_populates="quest")


# ── Physical Builds ───────────────────────────────────────────

class PhysicalBuild(Base):
    __tablename__ = "physical_builds"

    id               = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    child_id         = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    quest_id         = Column(UUID(as_uuid=True), ForeignKey("quests.id"), nullable=True)
    image_url        = Column(Text, nullable=False)
    asset_3d_url     = Column(Text, nullable=True)
    detected_objects = Column(JSONB, nullable=True)
    traits           = Column(JSONB, nullable=True)
    echo_reaction    = Column(Text, nullable=True)
    subject          = Column(String(20), nullable=True)
    created_at       = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    child = relationship("Profile", back_populates="builds", foreign_keys=[child_id])
    quest = relationship("Quest")


# ── Child Quests ──────────────────────────────────────────────

class ChildQuest(Base):
    __tablename__ = "child_quests"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    child_id     = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    quest_id     = Column(UUID(as_uuid=True), ForeignKey("quests.id", ondelete="CASCADE"), nullable=False)
    status       = Column(String(20), default="assigned")
    build_id     = Column(UUID(as_uuid=True), ForeignKey("physical_builds.id"), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        UniqueConstraint("child_id", "quest_id"),
        CheckConstraint("status IN ('assigned','in_progress','completed')", name="ck_cq_status"),
    )

    child = relationship("Profile", back_populates="child_quests")
    quest = relationship("Quest", back_populates="child_quests")
    build = relationship("PhysicalBuild")


# ── AI Interaction Logs ───────────────────────────────────────

class AIInteractionLog(Base):
    __tablename__ = "ai_interaction_logs"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    child_id     = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    build_id     = Column(UUID(as_uuid=True), ForeignKey("physical_builds.id"), nullable=True)
    echo_prompt  = Column(Text)
    child_reply  = Column(Text)
    model_used   = Column(String(50), default="gemini-1.5-flash")
    created_at   = Column(DateTime(timezone=True), server_default=func.now())

    child = relationship("Profile", back_populates="ai_logs")


# ── Parent Prompts ────────────────────────────────────────────

class ParentPrompt(Base):
    __tablename__ = "parent_prompts"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    parent_id    = Column(UUID(as_uuid=True), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    child_id     = Column(UUID(as_uuid=True), ForeignKey("profiles.id"), nullable=True)
    build_id     = Column(UUID(as_uuid=True), ForeignKey("physical_builds.id"), nullable=True)
    prompt_text  = Column(Text, nullable=False)
    mission_text = Column(Text)
    date         = Column(Date, default=date.today)
    is_read      = Column(Boolean, default=False)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())

    parent = relationship("Profile", back_populates="parent_prompts_sent", foreign_keys=[parent_id])
