"""
MindGrow — Echo AI Router (Neon DB Edition)
"""

import base64
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from loguru import logger

from database import get_db
from models.database import AIInteractionLog
from schemas import EchoAnalyzeRequest, EchoAnalyzeResponse, VoiceTranscribeRequest, VoiceTranscribeResponse
from ml_pipeline.gemini_vision import generate_echo_dialogue
from ml_pipeline.voice import transcribe_audio, synthesise_speech
from utils.auth import get_current_user

router = APIRouter()


@router.post("/analyze", response_model=EchoAnalyzeResponse)
async def echo_analyze(
    payload: EchoAnalyzeRequest,
    db: AsyncSession = Depends(get_db),
):
    """Analyse a base64 camera frame → Echo's contextual voice reply."""
    try:
        image_bytes = base64.b64decode(payload.image_base64)
        dialogue    = await generate_echo_dialogue(
            image_bytes=image_bytes,
            child_id=payload.child_id,
            context=payload.context or "general exploration",
        )
        audio_bytes = await synthesise_speech(dialogue["echo_text"])
        audio_b64   = base64.b64encode(audio_bytes).decode("utf-8") if audio_bytes else None

        # Log to Neon
        log = AIInteractionLog(
            child_id   =payload.child_id,
            build_id   =payload.build_id,
            echo_prompt=dialogue["echo_text"],
        )
        db.add(log)
        await db.commit()

        return EchoAnalyzeResponse(
            echo_text       =dialogue["echo_text"],
            audio_base64    =audio_b64,
            detected_summary=dialogue["detected_summary"],
            suggested_next  =dialogue["suggested_next"],
        )
    except Exception as e:
        logger.error(f"Echo analyze error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/transcribe", response_model=VoiceTranscribeResponse)
async def voice_transcribe(payload: VoiceTranscribeRequest):
    """Transcribe a base64 audio clip using Whisper."""
    audio_bytes = base64.b64decode(payload.audio_base64)
    result      = await transcribe_audio(audio_bytes, language=payload.language)
    return VoiceTranscribeResponse(transcript=result["transcript"], confidence=result["confidence"])


@router.websocket("/session")
async def echo_voice_session(websocket: WebSocket):
    """Full-duplex WebSocket voice session with Echo (STT → Gemini → TTS)."""
    await websocket.accept()
    child_id = "unknown"
    logger.info("Echo WebSocket session opened")

    try:
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            msg_type = msg.get("type")
            child_id = msg.get("child_id", child_id)

            if msg_type == "audio":
                audio_bytes = base64.b64decode(msg["data"])
                transcript  = await transcribe_audio(audio_bytes)
                reply       = await generate_echo_dialogue(
                    image_bytes=None,
                    child_id=child_id,
                    context=msg.get("context", ""),
                    user_speech=transcript["transcript"],
                )
                audio_out = await synthesise_speech(reply["echo_text"])
                audio_b64 = base64.b64encode(audio_out).decode("utf-8") if audio_out else None

                await websocket.send_text(json.dumps({
                    "type"      : "echo_reply",
                    "text"      : reply["echo_text"],
                    "audio"     : audio_b64,
                    "summary"   : reply["detected_summary"],
                    "transcript": transcript["transcript"],
                }))

            elif msg_type == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))

    except WebSocketDisconnect:
        logger.info(f"Echo WS closed for child: {child_id}")
    except Exception as e:
        logger.error(f"Echo WS error: {e}")
        await websocket.send_text(json.dumps({"type": "error", "message": str(e)}))
