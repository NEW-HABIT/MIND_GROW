"""Interactive quiz retrieval and server-graded attempt endpoints with speed fluency coefficient (FR-006)."""
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.catalogue.models import ApprovalStatus
from apps.controls.services import enforce_child_policy, record_usage
from apps.gamification.models import Mission
from apps.gamification.services import advance_missions, award_learning_reward
from apps.progress.services import update_topic_progress
from .models import Question, Quiz, QuizAttempt


class QuestionPublicSerializer(serializers.ModelSerializer):
    """Never expose correct_answer before submission."""

    class Meta:
        model = Question
        fields = ["id", "question_type", "prompt", "options", "hint", "difficulty", "order"]


class QuizDetailSerializer(serializers.ModelSerializer):
    questions = QuestionPublicSerializer(many=True, read_only=True)
    topic_title = serializers.CharField(source="topic.title", read_only=True)

    class Meta:
        model = Quiz
        fields = [
            "id",
            "topic",
            "topic_title",
            "title",
            "description",
            "pass_score",
            "xp_reward",
            "coin_reward",
            "is_boss_challenge",
            "questions",
        ]


class QuizDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        quiz = Quiz.objects.filter(id=id, status=ApprovalStatus.PUBLISHED).select_related(
            "topic", "topic__course", "topic__course__subject"
        ).first()
        if not quiz:
            return Response({"detail": "Quiz not found."}, status=status.HTTP_404_NOT_FOUND)

        child = getattr(request, "active_child", None)
        if child:
            enforce_child_policy(child, subject_slug=quiz.topic.course.subject.slug)

        return Response(QuizDetailSerializer(quiz).data)


class QuizAttemptSubmitView(APIView):
    """
    Grade quiz submission server-side using:
    Base Score = (correct / total) * 100
    Speed Coefficient = bounded fluency multiplier in [1.00, 1.15] when solved within target time.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        quiz = Quiz.objects.filter(id=id, status=ApprovalStatus.PUBLISHED).select_related(
            "topic", "topic__course", "topic__course__subject"
        ).first()
        if not quiz:
            return Response({"detail": "Quiz not found."}, status=status.HTTP_404_NOT_FOUND)

        child = getattr(request, "active_child", None)
        if not child:
            raise PermissionDenied("Select a child profile session before submitting a quiz.")

        subject_slug = quiz.topic.course.subject.slug
        enforce_child_policy(child, subject_slug=subject_slug)

        submitted_answers = request.data.get("answers", {})
        hints_used = max(0, int(request.data.get("hints_used", 0)))
        questions = list(quiz.questions.all())
        if not questions:
            return Response({"detail": "Quiz has no questions."}, status=status.HTTP_400_BAD_REQUEST)

        target_seconds = len(questions) * 20
        raw_duration = request.data.get("duration_seconds", target_seconds)
        try:
            duration_seconds = max(1, int(raw_duration))
        except (TypeError, ValueError):
            duration_seconds = target_seconds

        correct_count = 0
        feedback = []
        for q in questions:
            given = submitted_answers.get(str(q.id))
            expected = q.correct_answer
            is_correct = str(given).strip().lower() == str(expected).strip().lower()
            if is_correct:
                correct_count += 1
            feedback.append(
                {
                    "question_id": str(q.id),
                    "correct": is_correct,
                    "expected": expected,
                    "explanation": q.explanation,
                }
            )

        base_score = round((correct_count / len(questions)) * 100.0, 1)
        if base_score > 0 and duration_seconds <= target_seconds:
            speed_coefficient = round(
                min(1.15, 1.0 + 0.15 * ((target_seconds - duration_seconds) / target_seconds)),
                3,
            )
        else:
            speed_coefficient = 1.0

        score_percent = round(min(100.0, base_score * speed_coefficient), 1)
        passed = base_score >= quiz.pass_score
        prior_count = QuizAttempt.objects.filter(child=child, quiz=quiz).count()

        attempt = QuizAttempt.objects.create(
            child=child,
            quiz=quiz,
            answers=submitted_answers,
            base_score=base_score,
            speed_coefficient=speed_coefficient,
            score_percent=score_percent,
            duration_seconds=duration_seconds,
            passed=passed,
            hints_used=hints_used,
            attempt_number=prior_count + 1,
        )

        record_usage(child, duration_minutes=4, event_type="quiz_attempt", subject_slug=subject_slug)
        progress = update_topic_progress(
            child,
            quiz.topic,
            quiz_score=score_percent,
            hints_used=hints_used,
        )

        awarded = False
        updated_child = child
        if passed:
            awarded, updated_child = award_learning_reward(
                child,
                idempotency_key=f"quiz:{quiz.id}:pass",
                xp_delta=quiz.xp_reward,
                coin_delta=quiz.coin_reward,
                reason=f"Passed {quiz.title}",
                category="quiz",
            )
            if awarded:
                advance_missions(updated_child, Mission.ActionType.PASS_QUIZ)

        return Response(
            {
                "attempt_id": str(attempt.id),
                "attempt_number": attempt.attempt_number,
                "base_score": base_score,
                "speed_coefficient": speed_coefficient,
                "score_percent": score_percent,
                "duration_seconds": duration_seconds,
                "passed": passed,
                "pass_score": quiz.pass_score,
                "awarded": awarded,
                "xp_earned": quiz.xp_reward if awarded else 0,
                "coins_earned": quiz.coin_reward if awarded else 0,
                "topic_mastery": progress.mastery_estimate,
                "feedback": feedback,
                "child": {
                    "xp": updated_child.xp,
                    "level": updated_child.level,
                    "coins": updated_child.coins,
                },
            },
            status=status.HTTP_201_CREATED,
        )
