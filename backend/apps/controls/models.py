"""Parental screen-time policies, minimal usage logs, and notifications (FR-012, FR-013, FR-019)."""
import uuid
from django.db import models
from apps.accounts.models import ChildProfile


class ScreenTimePolicy(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.OneToOneField(ChildProfile, on_delete=models.CASCADE, related_name="screen_policy")
    daily_limit_minutes = models.PositiveIntegerField(default=45)
    allowed_start_hour = models.PositiveSmallIntegerField(default=0)
    allowed_end_hour = models.PositiveSmallIntegerField(default=24)
    rest_reminder_minutes = models.PositiveIntegerField(default=15)
    blocked_subject_slugs = models.JSONField(default=list, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.child.display_name}: {self.daily_limit_minutes}m/day"


class UsageEvent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(ChildProfile, on_delete=models.CASCADE, related_name="usage_events")
    event_type = models.CharField(max_length=40, default="learning_session")
    subject_slug = models.CharField(max_length=64, blank=True)
    duration_minutes = models.PositiveIntegerField(default=5)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
