"""Role-based and session-scoped permissions enforcing least privilege."""
from rest_framework.permissions import BasePermission, SAFE_METHODS
from apps.accounts.models import ChildProfile


def _is_child_session(request) -> bool:
    return getattr(request, "session_type", "parent") == "child"


def resolve_authorized_child(request, child_id) -> ChildProfile | None:
    """Return ChildProfile if current session is authorized to access it, else None."""
    user = request.user
    if not (user and user.is_authenticated):
        return None
    if _is_child_session(request):
        active_child = getattr(request, "active_child", None)
        if active_child and str(active_child.id) == str(child_id):
            return active_child
        return None
    if user.role == "admin":
        return ChildProfile.objects.filter(id=child_id).first()
    return ChildProfile.objects.filter(id=child_id, parent=user).first()


class IsParentSession(BasePermission):
    """Allow only authenticated Parent/Admin sessions (never scoped Child sessions)."""

    message = "This action requires an authenticated parent session."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and not _is_child_session(request)
            and user.role in ("parent", "admin")
        )


class IsParentOrAdminSession(BasePermission):
    """Allow only non-child Parent or Admin sessions."""

    message = "Restricted to parent or administrator accounts."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and not _is_child_session(request)
            and user.role in ("parent", "admin")
        )


class IsAdminSession(BasePermission):
    """Allow strictly Admin accounts (never Child or Parent)."""

    message = "Administrator permissions required."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and not _is_child_session(request)
            and user.role == "admin"
        )


class CanAccessChildProfile(BasePermission):
    """
    Parent/Admin can manage owned child profiles.
    Scoped Child session can ONLY read its own active ChildProfile.
    """

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated):
            return False
        if _is_child_session(request):
            return request.method in SAFE_METHODS
        return user.role in ("parent", "admin")

    def has_object_permission(self, request, view, obj):
        user = request.user
        if _is_child_session(request):
            active_child = getattr(request, "active_child", None)
            return bool(
                request.method in SAFE_METHODS
                and active_child is not None
                and obj.id == active_child.id
            )
        if user.role == "admin":
            return True
        return obj.parent_id == user.id
