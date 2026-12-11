from datetime import datetime

from pydantic import BaseModel, ConfigDict


class LogRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    timestamp: datetime
    level: str
    service: str
    environment: str
    host: str
    trace_id: str
    span_id: str
    parent_span_id: str | None
    client_ip: str
    country: str
    method: str
    route: str
    status: int
    duration_ms: int
    user_id: str
    event: str
    order_id: str | None
    order_value: float
    user_agent: str
    dataset_id: str


class PaginatedLogs(BaseModel):
    items: list[LogRecordResponse]
    page: int
    page_size: int
    total: int
    pages: int
