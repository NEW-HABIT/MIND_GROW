"""Interactive assessment models: Quiz, Question, and QuizAttempt (FR-006)."""
import uuid
from django.db import models
from apps.accounts.models import ChildProfile
from apps.catalogue.models import ApprovalStatus, Topic


class Quiz(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    topic = models.ForeignKey(Topic, on_delete=models.CASCADE, related_name="quizzes")
    title = models.CharField(max_length=140)
    description = models.TextField(blank=True)
    pass_score = models.PositiveIntegerField(default=60)
    xp_reward = models.PositiveIntegerField(default=40)
    coin_reward = models.PositiveIntegerField(default=20)
    is_boss_challenge = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=ApprovalStatus.choices, default=ApprovalStatus.PUBLISHED)

    def __str__(self) -> str:
        return self.title


class Question(models.Model):
    class QuestionType(models.TextChoices):
        MCQ = "mcq", "Multiple Choice"
        NUMERIC = "numeric", "Numeric Input"
        SEQUENCE = "sequence", "Ordering / Sequence"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name="questions")
    question_type = models.CharField(max_length=20, choices=QuestionType.choices, default=QuestionType.MCQ)
    prompt = models.TextField()
    options = models.JSONField(default=list, blank=True)
    correct_answer = models.JSONField(help_text="Exact expected string/number or list")
    hint = models.TextField(blank=True)
    explanation = models.TextField(blank=True)
    difficulty = models.PositiveSmallIntegerField(default=1)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order"]

    def __str__(self) -> str:
        return f"Q{self.order}: {self.prompt[:40]}"


class QuizAttempt(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(ChildProfile, on_delete=models.CASCADE, related_name="quiz_attempts")
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name="attempts")
    answers = models.JSONField(default=dict)
    base_score = models.FloatField(default=0.0)
    speed_coefficient = models.FloatField(default=1.0)
    score_percent = models.FloatField(default=0.0)
    duration_seconds = models.PositiveIntegerField(default=30)
    passed = models.BooleanField(default=False)
    hints_used = models.PositiveIntegerField(default=0)
    attempt_number = models.PositiveIntegerField(default=1)
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-completed_at"]
