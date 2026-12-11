import json

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.models import Base
from app.services import log_processor


def test_import_skips_invalid_records_and_duplicates(tmp_path, monkeypatch):
    database = create_engine(f"sqlite:///{tmp_path / 'test.db'}")
    Base.metadata.create_all(database)
    monkeypatch.setattr(log_processor, "SessionLocal", sessionmaker(bind=database))

    source = tmp_path / "logs.jsonl"
    record = {
        "timestamp": "2026-12-07T00:00:00Z",
        "level": "INFO",
        "service": "api-gateway",
        "environment": "production",
        "host": "api-gateway-1",
        "trace_id": "trace",
        "span_id": "span",
        "client_ip": "203.0.113.1",
        "country": "BR",
        "method": "GET",
        "route": "/api/v1/home",
        "status": 200,
        "duration_ms": 10,
        "user_id": "usr_test",
        "event": "request_processed",
        "order_value": 0,
        "user_agent": "test",
        "dataset_id": "test",
    }
    source.write_text(f"{json.dumps(record)}\nnot-json\n", encoding="utf-8")

    first = log_processor.import_logs(source)
    second = log_processor.import_logs(source)

    assert first == {
        "rows_read": 2,
        "rows_imported": 1,
        "rows_skipped": 0,
        "rows_invalid": 1,
    }
    assert second == {
        "rows_read": 2,
        "rows_imported": 0,
        "rows_skipped": 1,
        "rows_invalid": 1,
    }
