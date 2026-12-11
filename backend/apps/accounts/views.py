"""API views for authentication, parental gate, child profiles, and consent."""
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from apps.audit.services import log_audit_event
from .models import ChildProfile, ConsentRecord
from .permissions import CanAccessChildProfile, IsParentSession
from .serializers import (
    ChildProfileSerializer,
    ConsentRecordSerializer,
    LoginSerializer,
    RegisterParentSerializer,
    UpdateConsentSerializer,
    UserSerializer,
    VerifyPinSerializer,
)


def _issue_parent_tokens(user) -> dict[str, str]:
    refresh = RefreshToken.for_user(user)
    refresh["session_type"] = "parent"
    refresh["role"] = user.role
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


class RegisterParentView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterParentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        log_audit_event(
            actor=user,
            action="parent.registered",
            target_type="User",
            target_id=user.id,
            metadata={"role": user.role},
        )
        tokens = _issue_parent_tokens(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": tokens,
                "session_type": "parent",
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        log_audit_event(
            actor=user,
            action="auth.login",
            target_type="User",
            target_id=user.id,
            metadata={"role": user.role},
        )
        tokens = _issue_parent_tokens(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": tokens,
                "session_type": "parent",
            }
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        log_audit_event(
            actor=request.user,
            action="auth.logout",
            target_type="User",
            target_id=request.user.id,
            metadata={"session_type": getattr(request, "session_type", "parent")},
        )
        return Response({"detail": "Logged out successfully."})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        active_child = getattr(request, "active_child", None)
        return Response(
            {
                "user": UserSerializer(request.user).data,
                "session_type": getattr(request, "session_type", "parent"),
                "active_child": ChildProfileSerializer(active_child).data if active_child else None,
            }
        )


class VerifyParentPinView(APIView):
    """Guard Parent Dashboard & Parental Controls from accidental child access."""

    permission_classes = [IsParentSession]

    def post(self, request):
        serializer = VerifyPinSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        if not user.parent_pin_hash:
            return Response(
                {"verified": True, "pin_configured": False, "detail": "No parent PIN configured."}
            )
        verified = user.check_parent_pin(serializer.validated_data["pin"])
        if not verified:
            log_audit_event(
                actor=user,
                action="parent_pin.failed",
                target_type="User",
                target_id=user.id,
            )
            return Response({"verified": False, "detail": "Incorrect parent PIN."}, status=status.HTTP_403_FORBIDDEN)
        return Response({"verified": True, "pin_configured": True})


class ChildProfileListCreateView(generics.ListCreateAPIView):
    serializer_class = ChildProfileSerializer
    permission_classes = [CanAccessChildProfile]

    def get_queryset(self):
        user = self.request.user
        if getattr(self.request, "session_type", "parent") == "child":
            active_child = getattr(self.request, "active_child", None)
            return ChildProfile.objects.filter(id=active_child.id) if active_child else ChildProfile.objects.none()
        if user.role == "admin":
            return ChildProfile.objects.all()
        return ChildProfile.objects.filter(parent=user)

    def perform_create(self, serializer):
        child = serializer.save()
        log_audit_event(
            actor=self.request.user,
            action="child_profile.created",
            target_type="ChildProfile",
            target_id=child.id,
            metadata={"age_band": child.age_band, "consent_granted": child.has_granted_consent},
        )


class ChildProfileDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ChildProfileSerializer
    permission_classes = [CanAccessChildProfile]
    lookup_field = "id"

    def get_queryset(self):
        user = self.request.user
        if user.role == "admin":
            return ChildProfile.objects.all()
        return ChildProfile.objects.filter(parent=user)

    def perform_update(self, serializer):
        child = serializer.save()
        log_audit_event(
            actor=self.request.user,
            action="child_profile.updated",
            target_type="ChildProfile",
            target_id=child.id,
        )

    def perform_destroy(self, instance):
        child_id = instance.id
        instance.delete()
        log_audit_event(
            actor=self.request.user,
            action="child_profile.deleted",
            target_type="ChildProfile",
            target_id=child_id,
        )


class SelectChildSessionView(APIView):
    """Issue a least-privilege scoped JWT for a specific child learner."""

    permission_classes = [IsParentSession]

    def post(self, request, id):
        child = ChildProfile.objects.filter(id=id, parent=request.user).first()
        if child is None:
            raise PermissionDenied("Child profile not found for this parent account.")
        if not child.has_granted_consent:
            return Response(
                {"detail": "Verifiable parental consent must be granted before starting a child session."},
                status=status.HTTP_403_FORBIDDEN,
            )

        refresh = RefreshToken.for_user(request.user)
        refresh["session_type"] = "child"
        refresh["role"] = "child"
        refresh["child_profile_id"] = str(child.id)

        log_audit_event(
            actor=request.user,
            action="child_session.started",
            target_type="ChildProfile",
            target_id=child.id,
        )
        return Response(
            {
                "child": ChildProfileSerializer(child).data,
                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                },
                "session_type": "child",
            }
        )


class ChildConsentView(APIView):
    """Grant or withdraw parental consent for a child profile (FR-003)."""

    permission_classes = [IsParentSession]

    def post(self, request, id):
        child = ChildProfile.objects.filter(id=id, parent=request.user).first()
        if child is None:
            raise PermissionDenied("Child profile not found for this parent account.")

        serializer = UpdateConsentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        action = serializer.validated_data["action"]
        policy_version = serializer.validated_data["policy_version"]
        verification_ref = serializer.validated_data["verification_reference"]

        next_seq = (ConsentRecord.objects.filter(child=child).count()) + 1
        consent = ConsentRecord.objects.create(
            child=child,
            parent=request.user,
            policy_version=policy_version,
            sequence=next_seq,
        )
        if action == "grant":
            consent.mark_granted(verification_ref)
            audit_action = "consent.granted"
        else:
            consent.mark_withdrawn()
            audit_action = "consent.withdrawn"

        log_audit_event(
            actor=request.user,
            action=audit_action,
            target_type="ChildProfile",
            target_id=child.id,
            metadata={"policy_version": policy_version},
        )
        return Response(ConsentRecordSerializer(consent).data, status=status.HTTP_201_CREATED)
