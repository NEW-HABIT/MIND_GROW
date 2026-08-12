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

# Minimal valid 44-byte WAV header (8kHz 16-bit mono)
SILENT_WAV_HEADER = (
    b"RIFF\x24\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00"
    b"\x40\x1f\x00\x00\x80\x3e\x00\x00\x02\x00\x10\x00data\x00\x00\x00\x00"
)

async def synthesise_speech(text: str) -> Optional[bytes]:
    """ElevenLabs TTS mock / fallback."""
    logger.info(f"Synthesising speech: {text}")
    return SILENT_WAV_HEADER
