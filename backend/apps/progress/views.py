"""Progress, mastery, and adaptive recommendation endpoints (FR-007, FR-011)."""
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import resolve_authorized_child
from apps.assessments.models import QuizAttempt
from .models import LearningProgress
from .services import generate_recommendations_for_child


class ChildProgressView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Not authorized to view progress for this child.")

        progress_rows = LearningProgress.objects.filter(child=child).select_related(
            "topic", "topic__course", "topic__course__subject"
        )
        attempts = QuizAttempt.objects.filter(child=child).select_related("quiz")[:10]

        completed_activities = set()
        topics_data = []
        for row in progress_rows:
            for aid in row.completed_activity_ids or []:
                completed_activities.add(aid)
            topics_data.append(
                {
                    "topic_id": str(row.topic_id),
                    "topic_title": row.topic.title,
                    "subject": row.topic.course.subject.title,
                    "subject_slug": row.topic.course.subject.slug,
                    "mastery_estimate": row.mastery_estimate,
                    "status": row.status,
                    "attempts_count": row.attempts_count,
                    "completed_activity_count": len(row.completed_activity_ids or []),
                    "last_activity_at": row.last_activity_at,
                }
            )

        return Response(
            {
                "child_id": str(child.id),
                "completed_activities_count": len(completed_activities),
                "completed_activity_ids": list(completed_activities),
                "topics": topics_data,
                "recent_quizzes": [
                    {
                        "id": str(a.id),
                        "quiz_title": a.quiz.title,
                        "score_percent": a.score_percent,
                        "passed": a.passed,
                        "completed_at": a.completed_at,
                    }
                    for a in attempts
                ],
            }
        )


class ChildMasteryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Not authorized to view mastery for this child.")

        rows = LearningProgress.objects.filter(child=child).select_related("topic__course__subject")
        by_subject: dict[str, list[float]] = {}
        for row in rows:
            subj = row.topic.course.subject.title
            by_subject.setdefault(subj, []).append(row.mastery_estimate)

        summary = [
            {
                "subject": subj,
                "average_mastery": round(sum(scores) / len(scores), 1),
                "topics_tracked": len(scores),
            }
            for subj, scores in by_subject.items()
        ]
        return Response({"child_id": str(child.id), "subjects": summary})


class ChildRecommendationsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        child = resolve_authorized_child(request, id)
        if not child:
            raise PermissionDenied("Not authorized to view recommendations for this child.")

        recommendations = generate_recommendations_for_child(child)
        return Response({"child_id": str(child.id), "recommendations": recommendations})
