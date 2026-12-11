"""Gamification models: rewards, inventory, missions, and idempotent reward ledger (FR-008, FR-009, FR-010)."""
import uuid
from django.db import models
from apps.accounts.models import ChildProfile


class RewardItem(models.Model):
    class RewardType(models.TextChoices):
        BADGE = "badge", "Achievement Badge"
        AVATAR_ITEM = "avatar_item", "Avatar Cosmetic"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    reward_type = models.CharField(max_length=20, choices=RewardType.choices, default=RewardType.BADGE)
    coin_cost = models.PositiveIntegerField(default=0)
    icon_symbol = models.CharField(max_length=16, default="⭐")
    color_class = models.CharField(max_length=60, default="bg-amber-100 text-amber-800")
    unlock_rule = models.JSONField(default=dict, blank=True)

    def __str__(self) -> str:
        return self.title


class ChildInventory(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(ChildProfile, on_delete=models.CASCADE, related_name="inventory")
    reward = models.ForeignKey(RewardItem, on_delete=models.CASCADE, related_name="owners")
    equipped = models.BooleanField(default=False)
    unlocked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("child", "reward")


class Mission(models.Model):
    class Cadence(models.TextChoices):
        DAILY = "daily", "Daily"
        WEEKLY = "weekly", "Weekly"

    class ActionType(models.TextChoices):
        COMPLETE_ACTIVITY = "complete_activity", "Complete Learning Activity"
        PASS_QUIZ = "pass_quiz", "Pass Interactive Quiz"
        PLAY_GAME = "play_game", "Play Mini-Game"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=140)
    description = models.TextField(blank=True)
    cadence = models.CharField(max_length=16, choices=Cadence.choices, default=Cadence.DAILY)
    action_type = models.CharField(max_length=30, choices=ActionType.choices, default=ActionType.COMPLETE_ACTIVITY)
    target_count = models.PositiveIntegerField(default=3)
    xp_reward = models.PositiveIntegerField(default=40)
    coin_reward = models.PositiveIntegerField(default=25)
    is_active = models.BooleanField(default=True)

    def __str__(self) -> str:
        return f"[{self.cadence}] {self.title}"


class MissionProgress(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(ChildProfile, on_delete=models.CASCADE, related_name="mission_progress")
    mission = models.ForeignKey(Mission, on_delete=models.CASCADE, related_name="progress_records")
    period_key = models.CharField(max_length=24, db_index=True)
    current_count = models.PositiveIntegerField(default=0)
    completed = models.BooleanField(default=False)
    claimed = models.BooleanField(default=False)
    claimed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("child", "mission", "period_key")


class RewardTransaction(models.Model):
    """Prevents duplicate/fraudulent XP or coin claims via unique idempotency_key."""

    class Category(models.TextChoices):
        VIDEO_ACTIVITY = "video_activity", "Video / Lesson (Pv)"
        QUIZ = "quiz", "Quiz Evaluation (Pq)"
        GAME = "game", "Interactive Game (Pg)"
        MISSION = "mission", "Mission Bonus"
        AVATAR = "avatar", "Avatar Unlock"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(ChildProfile, on_delete=models.CASCADE, related_name="reward_transactions")
    idempotency_key = models.CharField(max_length=160)
    category = models.CharField(max_length=24, choices=Category.choices, default=Category.VIDEO_ACTIVITY)
    xp_delta = models.IntegerField(default=0)
    coin_delta = models.IntegerField(default=0)
    reason = models.CharField(max_length=140)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("child", "idempotency_key")
        ordering = ["-created_at"]
