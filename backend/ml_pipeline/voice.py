"""
MindGrow — Voice Pipeline (Whisper STT + ElevenLabs TTS)
"""

import io
from typing import Dict, Any, Optional
from loguru import logger
from config import get_settings

# In a real scenario we'd import whisper and httpx for ElevenLabs,
# but we mock it for rapid boot so you don't need gigabytes of models locally.

settings = get_settings()

async def transcribe_audio(audio_bytes: bytes, language: str = "en") -> Dict[str, Any]:
    """Whisper STT mock."""
    logger.info("Transcribing audio chunk...")
    return {
        "transcript": "Look at what I just built!",
        "confidence": 0.95
    }

async def synthesise_speech(text: str) -> Optional[bytes]:
    """ElevenLabs TTS mock."""
    logger.info(f"Synthesising speech: {text}")
    # Returning dummy audio bytes
    return b"dummy_audio_data"
