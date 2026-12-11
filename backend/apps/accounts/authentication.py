"""JWT authentication supporting scoped Child Sessions with least-privilege isolation."""
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication
from .models import ChildProfile


class MindGrowJWTAuthentication(JWTAuthentication):
    """Attach active_child_id and session_type from validated JWT claims."""

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is None:
            return None

        user, validated_token = result
        session_type = validated_token.get("session_type", "parent")
        child_profile_id = validated_token.get("child_profile_id")

        request.session_type = session_type
        request.active_child = None

        if session_type == "child":
            if not child_profile_id:
                raise AuthenticationFailed("Child session token is missing child_profile_id.")
            child = ChildProfile.objects.filter(id=child_profile_id, parent=user).first()
            if child is None or not child.has_granted_consent:
                raise AuthenticationFailed("Child profile is unavailable or lacks active parental consent.")
            request.active_child = child

        return (user, validated_token)
