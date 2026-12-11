from fastapi import APIRouter

from app.schemas.dashboard_schema import AuditEvent, AuditSummary
from app.services.audit_service import get_audit_events, get_audit_summary


router = APIRouter(prefix="/api/audit", tags=["audit"])


@router.get("/events", response_model=list[AuditEvent])
def audit_events():
    return get_audit_events()


@router.get("/summary", response_model=AuditSummary)
def audit_summary():
    events = get_audit_events()
    return get_audit_summary(events)
