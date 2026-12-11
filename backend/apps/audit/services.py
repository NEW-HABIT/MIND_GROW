"""Helper service for recording audit events consistently."""
from typing import Any
from uuid import UUID
from .models import AuditEvent


def log_audit_event(
    *,
    actor,
    action: str,
    target_type: str,
    target_id: UUID | str | None = None,
    metadata: dict[str, Any] | None = None,
) -> AuditEvent:
    """Persist an immutable audit log entry without storing sensitive child PII."""
    return AuditEvent.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        action=action,
        target_type=target_type,
        target_id=target_id,
        metadata=metadata or {},
    )
