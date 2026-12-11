"""Milo AI Tutor safety-guarded educational RAG service (FR-015, PRD §8.3)."""
import re
from django.db.models import Q
from apps.assessments.models import Question
from apps.catalogue.models import ApprovalStatus, LearningActivity, Topic

PROMPT_INJECTION_PATTERNS = [
    r"ignore (all |previous |prior )?instructions",
    r"system prompt",
    r"reveal your prompt",
    r"jailbreak",
    r"pretend to be a (human|doctor|therapist|friend)",
    r"bypass",
]

UNSAFE_OR_PII_PATTERNS = [
    r"\b\d{10}\b",  # phone number
    r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}",  # email
    r"\b(password|credit card|home address|aadhaar|ssn)\b",
]


def ask_milo_safely(*, question: str, age_band: str, topic_id: str | None = None) -> dict:
    """
    Answer child questions strictly within approved MindGrow educational content.
    Encourages reasoning with hints rather than giving away raw quiz answers.
    """
    cleaned = (question or "").strip()
    if not cleaned:
        return {
            "safe": True,
            "reply": "Hi! I'm Milo, your study buddy. Ask me about math, stories, or science!",
            "source_title": None,
            "hint_mode": True,
        }

    lowered = cleaned.lower()
    for pat in PROMPT_INJECTION_PATTERNS:
        if re.search(pat, lowered):
            return {
                "safe": False,
                "reply": (
                    "I'm Milo, an AI study helper! I can only help with MindGrow lessons and puzzles. "
                    "Ask a trusted parent or teacher if you need help with anything else."
                ),
                "source_title": None,
                "flagged": "prompt_injection_blocked",
            }

    for pat in UNSAFE_OR_PII_PATTERNS:
        if re.search(pat, lowered):
            return {
                "safe": False,
                "reply": (
                    "Please don't share personal details like emails, phone numbers, or addresses here! "
                    "Let's stick to learning questions."
                ),
                "source_title": None,
                "flagged": "pii_blocked",
            }

    # Retrieve approved educational context
    activities_qs = LearningActivity.objects.filter(status=ApprovalStatus.PUBLISHED).select_related("topic")
    if topic_id:
        activities_qs = activities_qs.filter(topic_id=topic_id)

    keywords = [w for w in re.findall(r"[a-zA-Z0-9]+", lowered) if len(w) >= 3]
    matched_activity = None
    if keywords:
        q_filter = Q()
        for kw in keywords[:5]:
            q_filter |= Q(title__icontains=kw) | Q(summary__icontains=kw) | Q(topic__title__icontains=kw)
        matched_activity = activities_qs.filter(q_filter).first()

    if not matched_activity and topic_id:
        matched_activity = activities_qs.first()

    # Check if question matches a quiz hint
    matched_question = None
    if keywords:
        qq = Q()
        for kw in keywords[:4]:
            qq |= Q(prompt__icontains=kw)
        matched_question = Question.objects.filter(qq).first()

    if matched_question and matched_question.hint:
        return {
            "safe": True,
            "reply": (
                f"Great question! Here is a helpful clue without spoiling the answer: "
                f"{matched_question.hint} What do you think happens next?"
            ),
            "source_title": matched_question.quiz.title,
            "hint_mode": True,
        }

    if matched_activity:
        steps = matched_activity.content_data.get("steps", [])
        tip = steps[0].get("body", "") if steps and isinstance(steps[0], dict) else matched_activity.summary
        short_tip = (tip or matched_activity.summary)[:220]
        tone_prefix = "Let's figure this out together! " if age_band == "early_5_7" else "Think through this clue: "
        return {
            "safe": True,
            "reply": f"{tone_prefix}{short_tip} Try breaking it into small steps!",
            "source_title": matched_activity.title,
            "hint_mode": True,
        }

    # General grounded fallback
    topics_list = list(Topic.objects.filter(status=ApprovalStatus.PUBLISHED).values_list("title", flat=True)[:4])
    suggestions = ", ".join(topics_list) if topics_list else "Counting, Addition, Space, or Stories"
    return {
        "safe": True,
        "reply": (
            f"I'm Milo, your AI learning helper (not a human teacher!). Right now I can help you "
            f"with approved MindGrow topics like: {suggestions}. Which one would you like a hint on?"
        ),
        "source_title": None,
        "hint_mode": True,
    }
