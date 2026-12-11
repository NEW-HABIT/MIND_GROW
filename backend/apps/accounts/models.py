"""Account, child profile, and verifiable parental consent models (FR-001, FR-002, FR-003)."""
import uuid
from django.conf import settings
from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    """Custom manager using email as the unique login identifier."""

    def create_user(self, email: str, password: str | None = None, **extra_fields):
        if not email:
            raise ValueError("Email address is required.")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, password: str, **extra_fields):
        extra_fields.setdefault("role", User.Role.ADMIN)
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        return self.create_user(email=email, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Primary adult/operator user account (Parent/Guardian, Educator, Admin)."""

    class Role(models.TextChoices):
        PARENT = "parent", "Parent / Guardian"
        EDUCATOR = "educator", "Educator"
        ADMIN = "admin", "Administrator"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=24, blank=True)
    full_name = models.CharField(max_length=120)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.PARENT)
    parent_pin_hash = models.CharField(max_length=256, blank=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    def set_parent_pin(self, raw_pin: str) -> None:
        self.parent_pin_hash = make_password(raw_pin)

    def check_parent_pin(self, raw_pin: str) -> bool:
        if not self.parent_pin_hash:
            return False
        return check_password(raw_pin, self.parent_pin_hash)

    def __str__(self) -> str:
        return f"{self.email} ({self.role})"


class ChildProfile(models.Model):
    """Child learner profile strictly linked to a parent/guardian account (FR-002)."""

    class AgeBand(models.TextChoices):
        EARLY_5_7 = "early_5_7", "Ages 5–7 (Early Learners)"
        EXPLORER_8_12 = "explorer_8_12", "Ages 8–12 (Explorers)"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    parent = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="children",
    )
    display_name = models.CharField(max_length=80)
    age_band = models.CharField(max_length=20, choices=AgeBand.choices, default=AgeBand.EARLY_5_7)
    interests = models.JSONField(default=list, blank=True)
    language = models.CharField(max_length=16, default="en")
    avatar_id = models.CharField(max_length=64, default="astro-kid")
    xp = models.PositiveIntegerField(default=0)
    level = models.PositiveIntegerField(default=1)
    coins = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at"]

    @property
    def has_granted_consent(self) -> bool:
        latest = self.consent_records.first()
        return bool(latest and latest.status == ConsentRecord.Status.GRANTED)

    def __str__(self) -> str:
        return f"{self.display_name} ({self.age_band})"


class ConsentRecord(models.Model):
    """Verifiable parental consent record required prior to child data processing (FR-003)."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        GRANTED = "granted", "Granted"
        WITHDRAWN = "withdrawn", "Withdrawn"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    child = models.ForeignKey(
        ChildProfile,
        on_delete=models.CASCADE,
        related_name="consent_records",
    )
    parent = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="consent_records",
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    policy_version = models.CharField(max_length=64)
    verification_reference = models.CharField(max_length=128, blank=True)
    consented_at = models.DateTimeField(null=True, blank=True)
    withdrawn_at = models.DateTimeField(null=True, blank=True)
    sequence = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-sequence", "-created_at"]

    def mark_granted(self, verification_reference: str = "") -> None:
        self.status = self.Status.GRANTED
        self.verification_reference = verification_reference or "parent-checkbox-verified"
        self.consented_at = timezone.now()
        self.withdrawn_at = None
        self.save()

    def mark_withdrawn(self) -> None:
        self.status = self.Status.WITHDRAWN
        self.withdrawn_at = timezone.now()
        self.save()
