"""Topic-level learner model, mastery tracking, and adaptive recommendations (FR-007, FR-011)."""
import uuid
from django.db import models
from apps.accounts.models import ChildProfile
from apps.catalogue.models import LearningActivity, Topic


class LearningProgress(models.Model):
    class Status(models.TextChoices):
        NOT_STARTED = "not_started", "Not Started"
        IN_PROGRESS = "in_progress", "In Progress"
        MASTERED = "mastered", "Mastered"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(ChildProfile, on_delete=models.CASCADE, related_name="learning_progress")
    topic = models.ForeignKey(Topic, on_delete=models.CASCADE, related_name="learner_progress")
    completed_activity_ids = models.JSONField(default=list, blank=True)
    mastery_estimate = models.FloatField(default=0.0)
    attempts_count = models.PositiveIntegerField(default=0)
    hints_used_total = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NOT_STARTED)
    last_activity_at = models.DateTimeField(auto_now=True)
    next_review_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("child", "topic")

    def __str__(self) -> str:
        return f"{self.child.display_name} -> {self.topic.title} ({self.mastery_estimate:.0f}%)"


class Recommendation(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(ChildProfile, on_delete=models.CASCADE, related_name="recommendations")
    topic = models.ForeignKey(Topic, on_delete=models.CASCADE, related_name="recommendations")
    activity = models.ForeignKey(
        LearningActivity,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recommendations",
    )
    rule_tag = models.CharField(max_length=40, default="next_in_path")
    reason = models.TextField()
    outcome = models.CharField(max_length=40, default="suggested")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
