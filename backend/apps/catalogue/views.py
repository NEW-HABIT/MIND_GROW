"""Catalogue, activity completion, and Admin CMS API views (FR-004, FR-005, FR-014)."""
from django.db.models import Q
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsAdminSession, IsParentOrAdminSession
from apps.audit.services import log_audit_event
from apps.controls.services import enforce_child_policy, get_or_create_policy, record_usage
from apps.gamification.models import Mission, RewardTransaction
from apps.gamification.services import advance_missions, award_learning_reward
from apps.progress.services import update_topic_progress
from .models import ApprovalStatus, Course, LearningActivity, Subject, Topic
from .serializers import (
    CourseSerializer,
    LearningActivitySerializer,
    SubjectSerializer,
    TopicSerializer,
)
from .youtube_service import resolve_youtube_oembed, search_educational_videos


class SubjectListView(generics.ListAPIView):
    serializer_class = SubjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Subject.objects.filter(is_active=True)
        child = getattr(self.request, "active_child", None)
        if child:
            policy = get_or_create_policy(child)
            if policy.blocked_subject_slugs:
                qs = qs.exclude(slug__in=policy.blocked_subject_slugs)
        return qs


class CourseListView(generics.ListAPIView):
    serializer_class = CourseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Course.objects.filter(status=ApprovalStatus.PUBLISHED, subject__is_active=True)
        subject_slug = self.request.query_params.get("subject")
        if subject_slug:
            qs = qs.filter(subject__slug=subject_slug)
        child = getattr(self.request, "active_child", None)
        if child:
            policy = get_or_create_policy(child)
            if policy.blocked_subject_slugs:
                qs = qs.exclude(subject__slug__in=policy.blocked_subject_slugs)
            qs = qs.filter(Q(age_band="all") | Q(age_band=child.age_band))
        return qs


class TopicDetailView(generics.RetrieveAPIView):
    serializer_class = TopicSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):
        return Topic.objects.filter(status=ApprovalStatus.PUBLISHED)


class ActivityDetailView(generics.RetrieveAPIView):
    serializer_class = LearningActivitySerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):
        return LearningActivity.objects.filter(status=ApprovalStatus.PUBLISHED)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        child = getattr(request, "active_child", None)
        if child:
            enforce_child_policy(child, subject_slug=instance.topic.course.subject.slug)
        return super().retrieve(request, *args, **kwargs)


class ActivityCompleteView(APIView):
    """Complete a learning activity: checks screen policy, updates mastery, awards XP/Coins idempotently."""

    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        activity = LearningActivity.objects.filter(id=id, status=ApprovalStatus.PUBLISHED).select_related(
            "topic", "topic__course", "topic__course__subject"
        ).first()
        if not activity:
            return Response({"detail": "Activity not found."}, status=status.HTTP_404_NOT_FOUND)

        child = getattr(request, "active_child", None)
        if not child:
            raise PermissionDenied("Select a child profile session before completing activities.")

        subject_slug = activity.topic.course.subject.slug
        enforce_child_policy(child, subject_slug=subject_slug)

        record_usage(
            child,
            duration_minutes=activity.duration_minutes,
            event_type="activity_complete",
            subject_slug=subject_slug,
        )
        progress = update_topic_progress(child, activity.topic, activity_id=str(activity.id))

        reward_category = (
            RewardTransaction.Category.GAME
            if activity.activity_type == LearningActivity.ActivityType.GAME
            else RewardTransaction.Category.VIDEO_ACTIVITY
        )
        awarded, updated_child = award_learning_reward(
            child,
            idempotency_key=f"activity:{activity.id}",
            xp_delta=activity.xp_reward,
            coin_delta=activity.coin_reward,
            reason=f"Completed {activity.title}",
            category=reward_category,
        )
        if awarded:
            action_type = (
                Mission.ActionType.PLAY_GAME
                if activity.activity_type == LearningActivity.ActivityType.GAME
                else Mission.ActionType.COMPLETE_ACTIVITY
            )
            advance_missions(updated_child, action_type)

        return Response(
            {
                "activity_id": str(activity.id),
                "awarded": awarded,
                "xp_earned": activity.xp_reward if awarded else 0,
                "coins_earned": activity.coin_reward if awarded else 0,
                "child": {
                    "xp": updated_child.xp,
                    "level": updated_child.level,
                    "coins": updated_child.coins,
                },
                "topic_mastery": progress.mastery_estimate,
            }
        )


# ---- Admin Content Management & Moderation Endpoints (FR-014) ----

class AdminCourseListCreateView(generics.ListCreateAPIView):
    serializer_class = CourseSerializer
    permission_classes = [IsAdminSession]
    queryset = Course.objects.all()

    def perform_create(self, serializer):
        course = serializer.save()
        log_audit_event(
            actor=self.request.user,
            action="admin.course.created",
            target_type="Course",
            target_id=course.id,
        )


class AdminTopicListCreateView(generics.ListCreateAPIView):
    serializer_class = TopicSerializer
    permission_classes = [IsAdminSession]
    queryset = Topic.objects.all()

    def perform_create(self, serializer):
        topic = serializer.save()
        log_audit_event(
            actor=self.request.user,
            action="admin.topic.created",
            target_type="Topic",
            target_id=topic.id,
        )


class AdminActivityListCreateView(generics.ListCreateAPIView):
    serializer_class = LearningActivitySerializer
    permission_classes = [IsAdminSession]
    queryset = LearningActivity.objects.select_related("topic", "topic__course__subject").all()

    def perform_create(self, serializer):
        activity = serializer.save(created_by=self.request.user)
        log_audit_event(
            actor=self.request.user,
            action="admin.activity.created",
            target_type="LearningActivity",
            target_id=activity.id,
        )


class AdminActivityDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = LearningActivitySerializer
    permission_classes = [IsAdminSession]
    queryset = LearningActivity.objects.all()
    lookup_field = "id"

    def perform_update(self, serializer):
        activity = serializer.save()
        log_audit_event(
            actor=self.request.user,
            action="admin.activity.updated",
            target_type="LearningActivity",
            target_id=activity.id,
            metadata={"status": activity.status},
        )


class YouTubeSearchView(APIView):
    """Free, keyless educational YouTube video search (RSS + oEmbed + optional API key)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        child = getattr(request, "active_child", None)
        if child:
            enforce_child_policy(child)
        query = request.query_params.get("q", "")
        videos = search_educational_videos(query)
        return Response({"query": query, "videos": videos})


class YouTubeResolveView(APIView):
    """Resolve any YouTube URL/ID into a safe youtube-nocookie embed using free oEmbed."""

    permission_classes = [IsParentOrAdminSession]

    def post(self, request):
        url_or_id = str(request.data.get("url_or_id", ""))
        try:
            data = resolve_youtube_oembed(url_or_id)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(data)


class YouTubeCompleteView(APIView):
    """Award Pv XP/Coins idempotently when a child finishes watching a searched educational video."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        child = getattr(request, "active_child", None)
        if not child:
            raise PermissionDenied("Select a child profile session before completing videos.")

        youtube_id = str(request.data.get("youtube_id", "")).strip()[:32]
        title = str(request.data.get("title", "Educational Video")).strip()[:120]
        if not youtube_id:
            return Response({"detail": "youtube_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        enforce_child_policy(child)
        record_usage(child, duration_minutes=5, event_type="youtube_video_watch", subject_slug="science")
        awarded, updated_child = award_learning_reward(
            child,
            idempotency_key=f"yt:{youtube_id}",
            xp_delta=20,
            coin_delta=10,
            reason=f"Watched {title}",
            category=RewardTransaction.Category.VIDEO_ACTIVITY,
        )
        if awarded:
            advance_missions(updated_child, Mission.ActionType.COMPLETE_ACTIVITY)

        return Response(
            {
                "youtube_id": youtube_id,
                "awarded": awarded,
                "xp_earned": 20 if awarded else 0,
                "coins_earned": 10 if awarded else 0,
                "child": {
                    "xp": updated_child.xp,
                    "level": updated_child.level,
                    "coins": updated_child.coins,
                },
            }
        )
