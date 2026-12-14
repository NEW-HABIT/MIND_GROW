"""Parent-only screen-time settings, usage reports, DPDP data export, and heartbeat endpoints."""
from django.db.models import Avg
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsParentSession, resolve_authorized_child
from apps.assessments.models import QuizAttempt
from apps.audit.services import log_audit_event
from apps.gamification.models import ChildInventory
from apps.progress.models import LearningProgress
from .models import ScreenTimePolicy
from .services import (
    build_parent_realtime_analytics,
    build_weekly_usage_breakdown,
    enforce_child_policy,
    get_or_create_policy,
    get_used_minutes_today,
    record_usage,
)


class ScreenTimePolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = ScreenTimePolicy
        fields = [
            "daily_limit_minutes",
            "allowed_start_hour",
            "allowed_end_hour",
            "rest_reminder_minutes",
            "blocked_subject_slugs",
            "updated_at",
        ]
        read_only_fields = ["updated_at"]

    def validate(self, attrs):
        start = attrs.get("allowed_start_hour", getattr(self.instance, "allowed_start_hour", 6))
        end = attrs.get("allowed_end_hour", getattr(self.instance, "allowed_end_hour", 21))
        if start >= end or start < 0 or end > 24:
            raise serializers.ValidationError("Allowed schedule hours must satisfy 0 <= start < end <= 24.")
        return attrs


class ChildSettingsView(APIView):
    """Strictly Parent-only endpoint for configuring screen-time limits and blocked subjects."""

    permission_classes = [IsParentSession]

    def get(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Child profile not found for this parent account.")
        policy = get_or_create_policy(child)
        return Response(ScreenTimePolicySerializer(policy).data)

    def patch(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Child profile not found for this parent account.")
        policy = get_or_create_policy(child)
        serializer = ScreenTimePolicySerializer(policy, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        log_audit_event(
            actor=request.user,
            action="parent_controls.updated",
            target_type="ChildProfile",
            target_id=child.id,
            metadata={
                "daily_limit_minutes": policy.daily_limit_minutes,
                "blocked_subject_slugs": policy.blocked_subject_slugs,
            },
        )
        return Response(serializer.data)


class ChildUsageSummaryView(APIView):
    """Parent-facing progress, time-use, quiz accuracy, and actionable notifications (FR-013, FR-019)."""

    permission_classes = [IsParentSession]

    def get(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Child profile not found for this parent account.")

        policy = get_or_create_policy(child)
        used_today = get_used_minutes_today(child)
        weekly = build_weekly_usage_breakdown(child)
        avg_quiz = QuizAttempt.objects.filter(child=child).aggregate(avg=Avg("score_percent"))["avg"] or 0.0
        topics_mastered = LearningProgress.objects.filter(
            child=child, status=LearningProgress.Status.MASTERED
        ).count()
        badges_count = ChildInventory.objects.filter(child=child).count()

        notifications = []
        if used_today >= policy.daily_limit_minutes:
            notifications.append(
                {
                    "type": "limit_reached",
                    "message": f"{child.display_name} reached today's {policy.daily_limit_minutes}-minute goal limit.",
                }
            )
        if topics_mastered > 0:
            notifications.append(
                {
                    "type": "milestone",
                    "message": f"{child.display_name} has mastered {topics_mastered} topic(s) so far!",
                }
            )

        return Response(
            {
                "child_id": str(child.id),
                "display_name": child.display_name,
                "used_minutes_today": used_today,
                "daily_limit_minutes": policy.daily_limit_minutes,
                "remaining_minutes_today": max(0, policy.daily_limit_minutes - used_today),
                "average_quiz_score": round(float(avg_quiz), 1),
                "topics_mastered": topics_mastered,
                "badges_count": badges_count,
                "weekly_usage": weekly,
                "notifications": notifications,
            }
        )


class ChildUsageHeartbeatView(APIView):
    """Check policy and record learning minutes while a child session is active."""

    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Not authorized for this child profile.")
        policy = enforce_child_policy(child)
        minutes = int(request.data.get("minutes", 1))
        subject_slug = str(request.data.get("subject_slug", ""))[:64]
        record_usage(child, duration_minutes=minutes, event_type="session_heartbeat", subject_slug=subject_slug)
        used_today = get_used_minutes_today(child)
        return Response(
            {
                "used_minutes_today": used_today,
                "daily_limit_minutes": policy.daily_limit_minutes,
                "remaining_minutes_today": max(0, policy.daily_limit_minutes - used_today),
            }
        )


class ChildDataExportView(APIView):
    """DPDP parent-accessible export of linked child profile, consent, and progress records."""

    permission_classes = [IsParentSession]

    def get(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Child profile not found for this parent account.")

        log_audit_event(
            actor=request.user,
            action="child_data.exported",
            target_type="ChildProfile",
            target_id=child.id,
        )

        return Response(
            {
                "profile": {
                    "id": str(child.id),
                    "display_name": child.display_name,
                    "age_band": child.age_band,
                    "language": child.language,
                    "xp": child.xp,
                    "level": child.level,
                    "coins": child.coins,
                    "created_at": child.created_at,
                },
                "consents": [
                    {
                        "status": c.status,
                        "policy_version": c.policy_version,
                        "consented_at": c.consented_at,
                        "withdrawn_at": c.withdrawn_at,
                    }
                    for c in child.consent_records.all()
                ],
                "learning_progress": [
                    {
                        "topic": p.topic.title,
                        "mastery_estimate": p.mastery_estimate,
                        "status": p.status,
                    }
                    for p in child.learning_progress.select_related("topic")
                ],
            }
        )


class ParentRealtimeAnalyticsView(APIView):
    """Real-time family-wide and per-child tracking analytics for parents."""

    permission_classes = [IsParentSession]

    def get(self, request):
        return Response(build_parent_realtime_analytics(request.user))
