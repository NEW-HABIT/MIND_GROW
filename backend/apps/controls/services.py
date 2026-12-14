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


def build_parent_realtime_analytics(user) -> dict:
    """Aggregate real-time, family-wide and per-child learning analytics for parents."""
    from django.db.models import Avg
    from apps.accounts.models import ChildProfile, ConsentRecord
    from apps.assessments.models import QuizAttempt
    from apps.catalogue.models import Subject
    from apps.gamification.models import ChildInventory, RewardTransaction
    from apps.progress.models import LearningProgress

    now = timezone.localtime()
    active_cutoff = now - timedelta(minutes=5)
    seven_days_ago = (now - timedelta(days=6)).replace(hour=0, minute=0, second=0, microsecond=0)

    if getattr(user, "role", None) == "admin":
        children = list(ChildProfile.objects.all().order_by("created_at"))
    else:
        children = list(ChildProfile.objects.filter(parent=user).order_by("created_at"))

    subjects = list(Subject.objects.filter(is_active=True).order_by("order", "title"))
    subject_title_by_slug = {s.slug: s.title for s in subjects}

    day_slots = []
    for offset in range(6, -1, -1):
        day = (now - timedelta(days=offset)).date()
        day_slots.append({"date": day.isoformat(), "label": day.strftime("%a")})

    family_daily_totals = {
        slot["date"]: {"date": slot["date"], "label": slot["label"], "total_minutes": 0, "by_child": {}}
        for slot in day_slots
    }
    family_subject_minutes: dict[str, int] = {}
    family_subject_scores: dict[str, list[float]] = {}

    children_payload = []
    all_quiz_scores: list[float] = []
    total_minutes_today = 0
    total_daily_limit = 0
    total_topics_mastered = 0
    total_xp = 0
    total_badges = 0
    active_now_count = 0

    for child in children:
        policy = get_or_create_policy(child)
        used_today = get_used_minutes_today(child, now=now)
        weekly = build_weekly_usage_breakdown(child)
        for w in weekly:
            slot = family_daily_totals.get(w["date"])
            if slot is not None:
                slot["total_minutes"] += w["minutes"]
                slot["by_child"][str(child.id)] = w["minutes"]

        latest_usage = UsageEvent.objects.filter(child=child).first()
        latest_progress = LearningProgress.objects.filter(child=child).order_by("-last_activity_at").first()
        latest_quiz = QuizAttempt.objects.filter(child=child).order_by("-completed_at").first()

        timestamps = [
            ts
            for ts in [
                latest_usage.created_at if latest_usage else None,
                latest_progress.last_activity_at if latest_progress else None,
                latest_quiz.completed_at if latest_quiz else None,
            ]
            if ts is not None
        ]
        last_active_at = max(timestamps) if timestamps else None
        is_active_now = bool(latest_usage and latest_usage.created_at >= active_cutoff)
        if is_active_now:
            active_now_count += 1

        quiz_qs = QuizAttempt.objects.filter(child=child)
        quizzes_taken = quiz_qs.count()
        avg_quiz = float(quiz_qs.aggregate(avg=Avg("score_percent"))["avg"] or 0.0)
        passed_count = quiz_qs.filter(passed=True).count()
        quiz_pass_rate = round((passed_count / quizzes_taken) * 100, 1) if quizzes_taken else 0.0
        if quizzes_taken:
            all_quiz_scores.extend(list(quiz_qs.values_list("score_percent", flat=True)))

        progress_rows = list(
            LearningProgress.objects.filter(child=child).select_related("topic__course__subject")
        )
        topics_mastered = sum(1 for r in progress_rows if r.status == LearningProgress.Status.MASTERED)
        topics_in_progress = sum(1 for r in progress_rows if r.status == LearningProgress.Status.IN_PROGRESS)
        completed_activities = set()
        subj_mastery_map: dict[str, list[float]] = {}
        for row in progress_rows:
            for aid in row.completed_activity_ids or []:
                completed_activities.add(aid)
            s_slug = row.topic.course.subject.slug
            subj_mastery_map.setdefault(s_slug, []).append(row.mastery_estimate)
            family_subject_scores.setdefault(s_slug, []).append(row.mastery_estimate)

        usage_7d_rows = (
            UsageEvent.objects.filter(child=child, created_at__gte=seven_days_ago)
            .exclude(subject_slug="")
            .values("subject_slug")
            .annotate(total=Sum("duration_minutes"))
        )
        child_subj_minutes = {r["subject_slug"]: int(r["total"] or 0) for r in usage_7d_rows}
        for s_slug, mins in child_subj_minutes.items():
            family_subject_minutes[s_slug] = family_subject_minutes.get(s_slug, 0) + mins

        all_subj_slugs = set(subj_mastery_map.keys()) | set(child_subj_minutes.keys())
        subject_mastery = []
        for s_slug in sorted(all_subj_slugs):
            scores = subj_mastery_map.get(s_slug, [])
            subject_mastery.append(
                {
                    "subject_slug": s_slug,
                    "subject": subject_title_by_slug.get(s_slug, s_slug.title()),
                    "average_mastery": round(sum(scores) / len(scores), 1) if scores else 0.0,
                    "topics_tracked": len(scores),
                    "minutes_7d": child_subj_minutes.get(s_slug, 0),
                }
            )

        badges_count = ChildInventory.objects.filter(child=child).count()
        latest_consent = child.consent_records.first()
        consent_status = latest_consent.status if latest_consent else ConsentRecord.Status.PENDING

        limit_mins = max(1, policy.daily_limit_minutes)
        usage_percent = min(100, round((used_today / limit_mins) * 100))

        alerts = []
        if used_today >= policy.daily_limit_minutes:
            alerts.append(
                {
                    "level": "warning",
                    "type": "limit_reached",
                    "message": f"Reached daily {policy.daily_limit_minutes}m screen-time limit.",
                }
            )
        elif usage_percent >= 80:
            alerts.append(
                {
                    "level": "info",
                    "type": "near_limit",
                    "message": f"At {usage_percent}% of daily limit ({used_today}/{policy.daily_limit_minutes}m).",
                }
            )
        if quizzes_taken > 0 and avg_quiz < 60:
            alerts.append(
                {
                    "level": "attention",
                    "type": "low_quiz_score",
                    "message": f"Average quiz score is {round(avg_quiz, 1)}% — consider reviewing recent topics.",
                }
            )
        if topics_mastered > 0:
            alerts.append(
                {
                    "level": "success",
                    "type": "milestone",
                    "message": f"Mastered {topics_mastered} topic(s) with {badges_count} badge(s) earned.",
                }
            )

        total_minutes_today += used_today
        total_daily_limit += policy.daily_limit_minutes
        total_topics_mastered += topics_mastered
        total_xp += child.xp
        total_badges += badges_count

        children_payload.append(
            {
                "id": str(child.id),
                "display_name": child.display_name,
                "age_band": child.age_band,
                "avatar_id": child.avatar_id,
                "level": child.level,
                "xp": child.xp,
                "coins": child.coins,
                "consent_status": consent_status,
                "is_active_now": is_active_now,
                "last_active_at": last_active_at.isoformat() if last_active_at else None,
                "current_subject": latest_usage.subject_slug if (latest_usage and is_active_now) else "",
                "used_minutes_today": used_today,
                "daily_limit_minutes": policy.daily_limit_minutes,
                "remaining_minutes_today": max(0, policy.daily_limit_minutes - used_today),
                "usage_percent": usage_percent,
                "average_quiz_score": round(avg_quiz, 1),
                "quiz_pass_rate": quiz_pass_rate,
                "quizzes_taken": quizzes_taken,
                "topics_mastered": topics_mastered,
                "topics_in_progress": topics_in_progress,
                "completed_activities_count": len(completed_activities),
                "badges_count": badges_count,
                "blocked_subject_slugs": policy.blocked_subject_slugs or [],
                "weekly_usage": weekly,
                "subject_mastery": subject_mastery,
                "alerts": alerts,
            }
        )

    # Family-wide subject breakdown
    all_family_slugs = set(subject_title_by_slug.keys()) | set(family_subject_minutes.keys()) | set(family_subject_scores.keys())
    subject_breakdown = []
    for s_slug in sorted(all_family_slugs):
        scores = family_subject_scores.get(s_slug, [])
        subject_breakdown.append(
            {
                "subject_slug": s_slug,
                "subject": subject_title_by_slug.get(s_slug, s_slug.title()),
                "minutes_7d": family_subject_minutes.get(s_slug, 0),
                "average_mastery": round(sum(scores) / len(scores), 1) if scores else 0.0,
                "topics_tracked": len(scores),
            }
        )

    # Live Activity Feed across all children
    child_ids = [c.id for c in children]
    feed_items = []
    if child_ids:
        for ev in UsageEvent.objects.filter(child_id__in=child_ids).select_related("child")[:12]:
            subj_label = subject_title_by_slug.get(ev.subject_slug, ev.subject_slug or "General")
            feed_items.append(
                {
                    "id": f"usage-{ev.id}",
                    "child_id": str(ev.child_id),
                    "child_name": ev.child.display_name,
                    "event_kind": "activity",
                    "title": f"Learning session ({subj_label})",
                    "detail": f"+{ev.duration_minutes}m logged",
                    "subject_slug": ev.subject_slug,
                    "timestamp": ev.created_at.isoformat(),
                }
            )
        for qa in QuizAttempt.objects.filter(child_id__in=child_ids).select_related("child", "quiz")[:10]:
            status_word = "Passed" if qa.passed else "Attempted"
            feed_items.append(
                {
                    "id": f"quiz-{qa.id}",
                    "child_id": str(qa.child_id),
                    "child_name": qa.child.display_name,
                    "event_kind": "quiz",
                    "title": f"{status_word} quiz: {qa.quiz.title}",
                    "detail": f"{round(qa.score_percent)}% score",
                    "subject_slug": "",
                    "timestamp": qa.completed_at.isoformat(),
                }
            )
        for tx in RewardTransaction.objects.filter(child_id__in=child_ids).select_related("child")[:10]:
            feed_items.append(
                {
                    "id": f"reward-{tx.id}",
                    "child_id": str(tx.child_id),
                    "child_name": tx.child.display_name,
                    "event_kind": "reward",
                    "title": tx.reason,
                    "detail": f"+{tx.xp_delta} XP · +{tx.coin_delta} coins",
                    "subject_slug": "",
                    "timestamp": tx.created_at.isoformat(),
                }
            )

    feed_items.sort(key=lambda item: item["timestamp"], reverse=True)
    live_feed = feed_items[:20]

    # Automated real-time insights
    insights = []
    if children_payload:
        if active_now_count > 0:
            active_names = ", ".join(c["display_name"] for c in children_payload if c["is_active_now"])
            insights.append(
                {
                    "kind": "live",
                    "title": "Active Learning Right Now",
                    "body": f"{active_names} currently active in the last 5 minutes.",
                }
            )
        scored_subjects = [s for s in subject_breakdown if s["topics_tracked"] > 0]
        if scored_subjects:
            top_subj = max(scored_subjects, key=lambda s: s["average_mastery"])
            insights.append(
                {
                    "kind": "strength",
                    "title": f"Strongest Subject: {top_subj['subject']}",
                    "body": f"Family mastery averages {top_subj['average_mastery']}% across {top_subj['topics_tracked']} tracked topic(s).",
                }
            )
            weak_subj = min(scored_subjects, key=lambda s: s["average_mastery"])
            if weak_subj["subject_slug"] != top_subj["subject_slug"] and weak_subj["average_mastery"] < 75:
                insights.append(
                    {
                        "kind": "focus",
                        "title": f"Growth Opportunity: {weak_subj['subject']}",
                        "body": f"Mastery is at {weak_subj['average_mastery']}% — short guided sessions can boost confidence.",
                    }
                )
        peak_day = max(family_daily_totals.values(), key=lambda d: d["total_minutes"], default=None)
        if peak_day and peak_day["total_minutes"] > 0:
            insights.append(
                {
                    "kind": "trend",
                    "title": f"Peak Day: {peak_day['label']}",
                    "body": f"{peak_day['total_minutes']} total learning minutes recorded across your children.",
                }
            )

    family_avg_quiz = round(sum(all_quiz_scores) / len(all_quiz_scores), 1) if all_quiz_scores else 0.0

    return {
        "server_time": now.isoformat(),
        "overview": {
            "total_children": len(children_payload),
            "active_now_count": active_now_count,
            "total_minutes_today": total_minutes_today,
            "total_daily_limit_minutes": total_daily_limit,
            "average_quiz_score": family_avg_quiz,
            "total_topics_mastered": total_topics_mastered,
            "total_xp": total_xp,
            "total_badges": total_badges,
        },
        "children": children_payload,
        "weekly_family_usage": list(family_daily_totals.values()),
        "subject_breakdown": subject_breakdown,
        "live_feed": live_feed,
        "insights": insights,
    }
