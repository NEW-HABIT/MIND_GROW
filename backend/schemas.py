"""
MindGrow — Pydantic Schemas
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime, date
from uuid import UUID

# ── Auth ──────────────────────────────────────────────────────

class SignUpRequest(BaseModel):
    email: str
    password: str
    display_name: str
    role: str

class SignInRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: UUID
    role: str
    display_name: str

class LinkChildRequest(BaseModel):
    child_email: str

class ProfileOut(BaseModel):
    id: UUID
    email: str
    display_name: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# ── Scan & ML ─────────────────────────────────────────────────

class DetectedObject(BaseModel):
    cls: str = Field(alias="class")
    confidence: float
    box: List[float]

class ExtractedTraits(BaseModel):
    primary_colors: List[str]
    complexity_score: float
    structural_integrity: str
    stability_score: float
    theme: str

class BuildScanResponse(BaseModel):
    build_id: UUID
    image_url: str
    detected_objects: List[Dict[str, Any]]
    traits: ExtractedTraits
    echo_reaction: str
    xp_earned: int

class BuildOut(BaseModel):
    id: UUID
    child_id: UUID
    image_url: str
    echo_reaction: Optional[str]
    subject: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True

# ── Echo AI ───────────────────────────────────────────────────

class EchoAnalyzeRequest(BaseModel):
    image_base64: str
    child_id: UUID
    build_id: Optional[UUID] = None
    context: Optional[str] = None

class EchoAnalyzeResponse(BaseModel):
    echo_text: str
    audio_base64: Optional[str] = None
    detected_summary: str
    suggested_next: str

class VoiceTranscribeRequest(BaseModel):
    audio_base64: str
    language: Optional[str] = "en"

class VoiceTranscribeResponse(BaseModel):
    transcript: str
    confidence: float

# ── Quests ────────────────────────────────────────────────────

class QuestCompletionRequest(BaseModel):
    quest_id: UUID
    build_id: UUID

class QuestCompletionResponse(BaseModel):
    message: str
    xp_earned: int

# ── Parent Bridge ─────────────────────────────────────────────

class ParentPromptOut(BaseModel):
    id: UUID
    child_id: Optional[UUID]
    build_id: Optional[UUID]
    prompt_text: str
    mission_text: Optional[str]
    date: date
    is_read: bool

    class Config:
        from_attributes = True

class MissionLogRequest(BaseModel):
    child_id: UUID
    mission_description: str
    completed: bool

class ChildActivitySummary(BaseModel):
    total_builds: int
    quests_completed: int
    last_active: Optional[datetime]
    unread_prompts: int
