"""Server-side parental screen-time and content policy enforcement (FR-012, FR-013)."""
from datetime import timedelta
from django.db.models import Sum
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied
from .models import ScreenTimePolicy, UsageEvent


def get_or_create_policy(child) -> ScreenTimePolicy:
    policy, _ = ScreenTimePolicy.objects.get_or_create(child=child)
    return policy


def get_used_minutes_today(child, now=None) -> int:
    now = now or timezone.now()
    start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    total = (
        UsageEvent.objects.filter(child=child, created_at__gte=start_of_day).aggregate(
            total=Sum("duration_minutes")
        )["total"]
        or 0
    )
    return int(total)


def enforce_child_policy(child, *, subject_slug: str | None = None, now=None) -> ScreenTimePolicy:
    """Strictly enforce schedule window, daily limit, and blocked categories server-side."""
    now = now or timezone.localtime()
    policy = get_or_create_policy(child)

    if subject_slug and subject_slug in (policy.blocked_subject_slugs or []):
        raise PermissionDenied(
            {
                "code": "CATEGORY_BLOCKED",
                "detail": "This subject category is currently paused by your parent.",
            }
        )

    current_hour = now.hour
    if not (policy.allowed_start_hour <= current_hour < policy.allowed_end_hour):
        raise PermissionDenied(
            {
                "code": "OUTSIDE_SCHEDULE",
                "detail": (
                    f"MindGrow is open between {policy.allowed_start_hour:02d}:00 and "
                    f"{policy.allowed_end_hour:02d}:00. Ask your parent to change your schedule."
                ),
            }
        )

    used_today = get_used_minutes_today(child, now=now)
    if used_today >= policy.daily_limit_minutes:
        raise PermissionDenied(
            {
                "code": "DAILY_LIMIT_REACHED",
                "detail": "You reached today's learning goal limit! Great job today—come back tomorrow.",
            }
        )
    return policy


def record_usage(child, *, duration_minutes: int, event_type: str, subject_slug: str = "") -> UsageEvent:
    safe_minutes = max(1, min(int(duration_minutes), 30))
    return UsageEvent.objects.create(
        child=child,
        duration_minutes=safe_minutes,
        event_type=event_type,
        subject_slug=subject_slug,
    )


def build_weekly_usage_breakdown(child) -> list[dict]:
    now = timezone.localtime()
    days = []
    for offset in range(6, -1, -1):
        day = (now - timedelta(days=offset)).date()
        mins = (
            UsageEvent.objects.filter(child=child, created_at__date=day).aggregate(
                total=Sum("duration_minutes")
            )["total"]
            or 0
        )
        days.append({"date": day.isoformat(), "label": day.strftime("%a"), "minutes": int(mins)})
    return days
