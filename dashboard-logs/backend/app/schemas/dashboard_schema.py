from datetime import datetime

from pydantic import BaseModel


class DashboardSummary(BaseModel):
    total_records: int
    level_counts: dict[str, int]
    request_count: int
    http_error_count: int
    average_duration_ms: float | None
    services_count: int
    first_timestamp: datetime | None
    last_timestamp: datetime | None


class TimeSeriesPoint(BaseModel):
    timestamp: datetime
    count: int
    errors: int


class CategoryPoint(BaseModel):
    name: str
    count: int


class ServiceLatency(BaseModel):
    service: str
    average_ms: float
    maximum_ms: int
    count: int


class DashboardCharts(BaseModel):
    activity: list[TimeSeriesPoint]
    levels: list[CategoryPoint]
    services: list[CategoryPoint]
    http_statuses: list[CategoryPoint]
    service_latency: list[ServiceLatency]


class AuditEvent(BaseModel):
    id: str
    detected_at: datetime
    occurrence_type: str
    severity: str
    service: str
    client_ip: str | None
    user_id: str | None
    event_count: int
    reason: str
    related_ids: list[int]


class AuditSummary(BaseModel):
    total_events: int
    by_severity: dict[str, int]
    by_type: dict[str, int]
