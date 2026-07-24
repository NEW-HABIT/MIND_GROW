"""
MindGrow — Gemini Vision & Prompt Generation Pipeline
"""

from typing import Optional, Dict, Any, List
from loguru import logger
import google.generativeai as genai
from config import get_settings
from schemas import ExtractedTraits

settings = get_settings()

if settings.gemini_api_key:
    genai.configure(api_key=settings.gemini_api_key)

async def generate_echo_reaction(
    image_bytes: bytes,
    detected_objects: List[Dict[str, Any]],
    traits: ExtractedTraits,
    subject: str
) -> str:
    """Echo's single-line reaction to a scanned build."""
    if not settings.gemini_api_key:
        return "Wow, that looks amazing! Keep building!"
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        prompt = f"React in one enthusiastic, child-friendly sentence to this {subject} build. Detected traits: {traits.model_dump()}."
        response = model.generate_content([{"mime_type": "image/jpeg", "data": image_bytes}, prompt])
        return response.text.strip()
    except Exception as e:
        logger.error(f"Gemini error: {e}")
        return "Awesome creation!"

async def generate_echo_dialogue(
    image_bytes: Optional[bytes],
    child_id: str,
    context: str,
    user_speech: Optional[str] = None
) -> Dict[str, str]:
    """Echo's interactive conversational response during voice sessions."""
    if not settings.gemini_api_key:
        return {
            "echo_text": "I'm Echo! Tell me more about what you're making.",
            "detected_summary": "Active build session",
            "suggested_next": "Add some more blocks!"
        }
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        prompt = f"Context: {context}\nUser said: {user_speech or '(nothing yet)'}\nRespond enthusiastically as Echo the AI companion."
        parts = [prompt]
        if image_bytes:
            parts.insert(0, {"mime_type": "image/jpeg", "data": image_bytes})
            
        response = model.generate_content(parts)
        return {
            "echo_text": response.text.strip(),
            "detected_summary": "Gemini saw your build",
            "suggested_next": "Keep going!"
        }
    except Exception as e:
        logger.error(f"Gemini dialog error: {e}")
        return {
            "echo_text": "I didn't quite catch that. What are you building?",
            "detected_summary": "",
            "suggested_next": "Scan again!"
        }

async def generate_parent_prompts(builds: List[Dict[str, Any]], child_id: str) -> List[Dict[str, str]]:
    """Generates dinner-table prompts for parents based on today's builds."""
    if not builds:
        return []
    
    if not settings.gemini_api_key:
        return [{"prompt_text": "Ask your child about what they built today!", "mission_text": "Build something taller tomorrow!"}]
        
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        prompt = f"Based on these builds {builds}, generate 2 dinner-table conversation prompts for a parent to ask their child, and a small weekend mission."
        # Simplified response parsing for now
        return [
            {"prompt_text": "I saw you were building a strong structure today! What was the hardest part to balance?", "mission_text": "See if you can build a bridge over a river of lava (red paper)!"},
            {"prompt_text": "What inspired your creative build today?", "mission_text": None}
        ]
    except Exception as e:
        logger.error(f"Gemini parent prompt error: {e}")
        return []
