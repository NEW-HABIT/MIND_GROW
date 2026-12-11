"""Serializers for parent auth, child profiles, and parental consent."""
from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import ChildProfile, ConsentRecord, User


class UserSerializer(serializers.ModelSerializer):
    has_parent_pin = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "email", "phone", "full_name", "role", "has_parent_pin", "created_at"]
        read_only_fields = fields

    def get_has_parent_pin(self, obj: User) -> bool:
        return bool(obj.parent_pin_hash)


class RegisterParentSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    full_name = serializers.CharField(max_length=120)
    phone = serializers.CharField(max_length=24, required=False, allow_blank=True, default="")
    parent_pin = serializers.RegexField(
        regex=r"^\d{4}$",
        write_only=True,
        required=False,
        allow_blank=True,
        help_text="Optional 4-digit PIN used to guard parental controls on shared devices.",
    )

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data):
        pin = validated_data.pop("parent_pin", "")
        user = User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            full_name=validated_data["full_name"],
            phone=validated_data.get("phone", ""),
            role=User.Role.PARENT,
        )
        if pin:
            user.set_parent_pin(pin)
            user.save(update_fields=["parent_pin_hash"])
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs["email"].strip().lower()
        user = authenticate(email=email, password=attrs["password"])
        if not user or not user.is_active:
            raise serializers.ValidationError("Invalid email or password.")
        attrs["user"] = user
        return attrs


class VerifyPinSerializer(serializers.Serializer):
    pin = serializers.RegexField(regex=r"^\d{4}$")


class ConsentRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = ConsentRecord
        fields = [
            "id",
            "status",
            "policy_version",
            "verification_reference",
            "consented_at",
            "withdrawn_at",
            "created_at",
        ]
        read_only_fields = fields


class ChildProfileSerializer(serializers.ModelSerializer):
    consent_status = serializers.SerializerMethodField()
    consent_accepted = serializers.BooleanField(write_only=True, required=False, default=False)
    policy_version = serializers.CharField(
        write_only=True,
        required=False,
        default=settings.MINDGROW_CONSENT_POLICY_VERSION,
    )

    class Meta:
        model = ChildProfile
        fields = [
            "id",
            "display_name",
            "age_band",
            "interests",
            "language",
            "avatar_id",
            "xp",
            "level",
            "coins",
            "consent_status",
            "consent_accepted",
            "policy_version",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "xp", "level", "coins", "consent_status", "created_at", "updated_at"]

    def get_consent_status(self, obj: ChildProfile) -> str:
        latest = obj.consent_records.first()
        return latest.status if latest else ConsentRecord.Status.PENDING

    def create(self, validated_data):
        consent_accepted = validated_data.pop("consent_accepted", False)
        policy_version = validated_data.pop("policy_version", settings.MINDGROW_CONSENT_POLICY_VERSION)
        parent = self.context["request"].user
        child = ChildProfile.objects.create(parent=parent, **validated_data)
        consent = ConsentRecord.objects.create(
            child=child,
            parent=parent,
            policy_version=policy_version,
        )
        if consent_accepted:
            consent.mark_granted()
        return child


class UpdateConsentSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=["grant", "withdraw"])
    policy_version = serializers.CharField(
        max_length=64,
        required=False,
        default=settings.MINDGROW_CONSENT_POLICY_VERSION,
    )
    verification_reference = serializers.CharField(max_length=128, required=False, allow_blank=True, default="")
