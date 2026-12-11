from django.db.models import Q
from rest_framework import generics
from rest_framework.exceptions import PermissionDenied
from apps.accounts.permissions import IsParentOrAdminSession
from .models import AuditEvent
from .serializers import AuditEventSerializer


class AuditEventListView(generics.ListAPIView):
    """Read-only audit log view scoped strictly by role (Admin = all, Parent = own/children)."""

    serializer_class = AuditEventSerializer
    permission_classes = [IsParentOrAdminSession]

    def get_queryset(self):
        user = self.request.user
        if user.role == "admin":
            return AuditEvent.objects.select_related("actor").all()
        if user.role == "parent":
            child_ids = list(user.children.values_list("id", flat=True))
            return AuditEvent.objects.select_related("actor").filter(
                Q(actor=user) | Q(target_id__in=child_ids)
            )
        raise PermissionDenied("Audit history is restricted to parents and administrators.")
