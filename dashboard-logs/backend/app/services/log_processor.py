import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.dialects.sqlite import insert

from app.database.connection import SessionLocal
from app.database.models import ImportState, LogRecord


REQUIRED_FIELDS = {
    "timestamp",
    "level",
    "service",
    "environment",
    "host",
    "trace_id",
    "span_id",
    "client_ip",
    "country",
    "method",
    "route",
    "status",
    "duration_ms",
    "user_id",
    "event",
    "order_value",
    "user_agent",
    "dataset_id",
}
INTEGER_FIELDS = {"status", "duration_ms"}
NUMBER_FIELDS = {"order_value"}
STRING_FIELDS = REQUIRED_FIELDS - INTEGER_FIELDS - NUMBER_FIELDS
BATCH_SIZE = 1000


def _parse_timestamp(value: Any) -> datetime:
    if not isinstance(value, str):
        raise ValueError("timestamp must be a string")
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed


def _validate_record(record: Any) -> dict[str, Any]:
    if not isinstance(record, dict):
        raise ValueError("record must be a JSON object")
    missing = REQUIRED_FIELDS - record.keys()
    if missing:
        raise ValueError(f"missing required fields: {', '.join(sorted(missing))}")

    for field in STRING_FIELDS:
        if not isinstance(record[field], str) or not record[field]:
            raise ValueError(f"{field} must be a non-empty string")
    for field in INTEGER_FIELDS:
        if isinstance(record[field], bool) or not isinstance(record[field], int):
            raise ValueError(f"{field} must be an integer")
    if isinstance(record["order_value"], bool) or not isinstance(record["order_value"], (int, float)):
        raise ValueError("order_value must be numeric")
    if record.get("parent_span_id") is not None and not isinstance(record["parent_span_id"], str):
        raise ValueError("parent_span_id must be a string or null")
    if record.get("order_id") is not None and not isinstance(record["order_id"], str):
        raise ValueError("order_id must be a string or null")

    parsed = dict(record)
    parsed["timestamp"] = _parse_timestamp(record["timestamp"])
    parsed["order_value"] = float(record["order_value"])
    return parsed


def _fingerprint(raw_line: str) -> str:
    return hashlib.sha256(raw_line.encode("utf-8")).hexdigest()


def _to_model(record: dict[str, Any], fingerprint: str, raw_line: str) -> dict[str, Any]:
    return {
        "source_fingerprint": fingerprint,
        "timestamp": record["timestamp"],
        "level": record["level"],
        "service": record["service"],
        "environment": record["environment"],
        "host": record["host"],
        "trace_id": record["trace_id"],
        "span_id": record["span_id"],
        "parent_span_id": record.get("parent_span_id"),
        "client_ip": record["client_ip"],
        "country": record["country"],
        "method": record["method"],
        "route": record["route"],
        "status": record["status"],
        "duration_ms": record["duration_ms"],
        "user_id": record["user_id"],
        "event": record["event"],
        "order_id": record.get("order_id"),
        "order_value": record["order_value"],
        "user_agent": record["user_agent"],
        "dataset_id": record["dataset_id"],
        "raw_json": raw_line.rstrip("\r\n"),
    }


def import_logs(source_file: Path, batch_size: int = BATCH_SIZE) -> dict[str, int]:
    source_file = source_file.resolve()
    if not source_file.is_file():
        raise FileNotFoundError(f"Log file not found: {source_file}")

    db = SessionLocal()
    batch: list[dict[str, Any]] = []
    counters = {"rows_read": 0, "rows_imported": 0, "rows_skipped": 0, "rows_invalid": 0}
    try:
        state = db.get(ImportState, 1)
        if state is None:
            state = ImportState(id=1, source_file=str(source_file), status="running")
            db.add(state)
        else:
            state.source_file = str(source_file)
            state.status = "running"
            state.error = None
            state.rows_read = 0
            state.rows_imported = 0
            state.rows_skipped = 0
            state.rows_invalid = 0
        state.started_at = datetime.now(timezone.utc)
        state.finished_at = None
        db.commit()

        def flush() -> None:
            if not batch:
                return
            statement = insert(LogRecord).values(batch).on_conflict_do_nothing(
                index_elements=["source_fingerprint"]
            )
            result = db.execute(statement)
            inserted = result.rowcount or 0
            counters["rows_imported"] += inserted
            counters["rows_skipped"] += len(batch) - inserted
            batch.clear()
            db.commit()
            state.rows_read = counters["rows_read"]
            state.rows_imported = counters["rows_imported"]
            state.rows_skipped = counters["rows_skipped"]
            state.rows_invalid = counters["rows_invalid"]
            db.commit()

        with source_file.open("r", encoding="utf-8") as stream:
            for raw_line in stream:
                counters["rows_read"] += 1
                try:
                    record = _validate_record(json.loads(raw_line))
                except (json.JSONDecodeError, ValueError, TypeError):
                    counters["rows_invalid"] += 1
                    continue
                batch.append(_to_model(record, _fingerprint(raw_line), raw_line))
                if len(batch) >= batch_size:
                    flush()

        flush()
        state.status = "completed"
        state.finished_at = datetime.now(timezone.utc)
        state.rows_read = counters["rows_read"]
        state.rows_imported = counters["rows_imported"]
        state.rows_skipped = counters["rows_skipped"]
        state.rows_invalid = counters["rows_invalid"]
        db.commit()
        return counters
    except Exception as exc:
        db.rollback()
        state.status = "failed"
        state.error = str(exc)
        state.finished_at = datetime.now(timezone.utc)
        db.commit()
        raise
    finally:
        db.close()


def get_import_status() -> dict[str, Any]:
    db = SessionLocal()
    try:
        state = db.scalar(select(ImportState).where(ImportState.id == 1))
        if state is None:
            return {
                "status": "idle",
                "source_file": None,
                "rows_read": 0,
                "rows_imported": 0,
                "rows_skipped": 0,
                "rows_invalid": 0,
                "started_at": None,
                "finished_at": None,
                "error": None,
            }
        return {
            "status": state.status,
            "source_file": state.source_file,
            "rows_read": state.rows_read,
            "rows_imported": state.rows_imported,
            "rows_skipped": state.rows_skipped,
            "rows_invalid": state.rows_invalid,
            "started_at": state.started_at,
            "finished_at": state.finished_at,
            "error": state.error,
        }
    finally:
        db.close()
