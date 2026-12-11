from datetime import datetime
from math import ceil

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import LogRecord
from app.schemas.log_schema import LogRecordResponse, PaginatedLogs


router = APIRouter(prefix="/api/logs", tags=["logs"])


@router.get("/options")
def log_options(db: Session = Depends(get_db)):
    levels = db.scalars(select(LogRecord.level).distinct().order_by(LogRecord.level)).all()
    services = db.scalars(select(LogRecord.service).distinct().order_by(LogRecord.service)).all()
    statuses = db.scalars(select(LogRecord.status).distinct().order_by(LogRecord.status)).all()
    return {"levels": levels, "services": services, "statuses": statuses}


@router.get("", response_model=PaginatedLogs)
def list_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    search: str | None = Query(None, max_length=200),
    level: str | None = Query(None, max_length=16),
    service: str | None = Query(None, max_length=64),
    status: int | None = Query(None, ge=100, le=599),
    start: datetime | None = None,
    end: datetime | None = None,
    db: Session = Depends(get_db),
):
    filters = []
    if search:
        term = f"%{search}%"
        filters.append(
            or_(
                LogRecord.event.ilike(term),
                LogRecord.route.ilike(term),
                LogRecord.service.ilike(term),
                LogRecord.user_id.ilike(term),
                LogRecord.client_ip.ilike(term),
                LogRecord.trace_id.ilike(term),
            )
        )
    if level:
        filters.append(LogRecord.level == level)
    if service:
        filters.append(LogRecord.service == service)
    if status is not None:
        filters.append(LogRecord.status == status)
    if start:
        filters.append(LogRecord.timestamp >= start)
    if end:
        filters.append(LogRecord.timestamp <= end)

    statement = select(LogRecord)
    count_statement = select(func.count(LogRecord.id))
    if filters:
        statement = statement.where(and_(*filters))
        count_statement = count_statement.where(and_(*filters))
    total = db.scalar(count_statement) or 0
    items = db.scalars(
        statement.order_by(LogRecord.timestamp.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()
    return {
        "items": items,
        "page": page,
        "page_size": page_size,
        "total": total,
        "pages": ceil(total / page_size) if total else 0,
    }


@router.get("/{log_id}", response_model=LogRecordResponse)
def get_log(log_id: int, db: Session = Depends(get_db)):
    record = db.get(LogRecord, log_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Log não encontrado")
    return record
