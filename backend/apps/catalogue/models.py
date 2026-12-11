"""Curriculum catalogue models and Admin CMS workflow (FR-004, FR-005, FR-014)."""
import uuid
from django.conf import settings
from django.db import models


class ApprovalStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    IN_REVIEW = "in_review", "In Review"
    PUBLISHED = "published", "Published"
    ARCHIVED = "archived", "Archived"


class Subject(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=80)
    description = models.TextField(blank=True)
    icon_name = models.CharField(max_length=40, default="book")
    color_theme = models.CharField(max_length=40, default="indigo")
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "title"]

    def __str__(self) -> str:
        return self.title


class Course(models.Model):
    class AgeBand(models.TextChoices):
        EARLY_5_7 = "early_5_7", "Ages 5–7"
        EXPLORER_8_12 = "explorer_8_12", "Ages 8–12"
        ALL = "all", "Ages 5–12"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="courses")
    title = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    age_band = models.CharField(max_length=20, choices=AgeBand.choices, default=AgeBand.ALL)
    order = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=ApprovalStatus.choices, default=ApprovalStatus.PUBLISHED)

    class Meta:
        ordering = ["order", "title"]

    def __str__(self) -> str:
        return f"{self.subject.title}: {self.title}"


class Topic(models.Model):
    class Difficulty(models.TextChoices):
        EASY = "easy", "Easy"
        MEDIUM = "medium", "Medium"
        HARD = "hard", "Hard"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="topics")
    title = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    difficulty = models.CharField(max_length=20, choices=Difficulty.choices, default=Difficulty.EASY)
    prerequisite_topic = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="unlocks",
    )
    order = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=ApprovalStatus.choices, default=ApprovalStatus.DRAFT)

    class Meta:
        ordering = ["order", "title"]

    def __str__(self) -> str:
        return self.title


class LearningActivity(models.Model):
    class ActivityType(models.TextChoices):
        VIDEO = "video", "Educational Video"
        STORY = "story", "Interactive Story"
        LESSON = "lesson", "Guided Lesson"
        PUZZLE = "puzzle", "Puzzle"
        GAME = "game", "Mini-Game"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    topic = models.ForeignKey(Topic, on_delete=models.CASCADE, related_name="activities")
    title = models.CharField(max_length=140)
    summary = models.TextField(blank=True)
    activity_type = models.CharField(max_length=20, choices=ActivityType.choices, default=ActivityType.LESSON)
    content_data = models.JSONField(default=dict, blank=True)
    thumbnail_url = models.CharField(max_length=255, blank=True)
    duration_minutes = models.PositiveIntegerField(default=5)
    xp_reward = models.PositiveIntegerField(default=25)
    coin_reward = models.PositiveIntegerField(default=10)
    order = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=ApprovalStatus.choices, default=ApprovalStatus.DRAFT)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_activities",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "title"]

    def __str__(self) -> str:
        return f"{self.title} ({self.status})"
