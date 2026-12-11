from datetime import datetime, timedelta, timezone

from sqlalchemy import case, func, select

from app.database.connection import SessionLocal
from app.database.models import LogRecord


def get_summary() -> dict:
    db = SessionLocal()
    try:
        total = db.scalar(select(func.count(LogRecord.id))) or 0
        levels = dict(db.execute(select(LogRecord.level, func.count(LogRecord.id)).group_by(LogRecord.level)).all())
        request_count = db.scalar(
            select(func.count(LogRecord.id)).where(LogRecord.method.in_(("GET", "POST", "PUT", "DELETE")))
        ) or 0
        http_error_count = db.scalar(
            select(func.count(LogRecord.id)).where(LogRecord.status >= 400)
        ) or 0
        average_duration = db.scalar(select(func.avg(LogRecord.duration_ms)))
        service_count = db.scalar(select(func.count(func.distinct(LogRecord.service)))) or 0
        bounds = db.execute(
            select(func.min(LogRecord.timestamp), func.max(LogRecord.timestamp))
        ).one()
        return {
            "total_records": total,
            "level_counts": {key: levels.get(key, 0) for key in ("INFO", "WARN", "ERROR")},
            "request_count": request_count,
            "http_error_count": http_error_count,
            "average_duration_ms": round(float(average_duration), 2) if average_duration is not None else None,
            "services_count": service_count,
            "first_timestamp": bounds[0],
            "last_timestamp": bounds[1],
        }
    finally:
        db.close()


def get_charts() -> dict:
    db = SessionLocal()
    try:
        first = db.scalar(select(func.min(LogRecord.timestamp)))
        last = db.scalar(select(func.max(LogRecord.timestamp)))
        activity = []
        if first and last:
            bucket_seconds = 300
            bucket = (
                func.strftime(
                    "%s",
                    func.datetime(
                        func.floor(func.strftime("%s", LogRecord.timestamp) / bucket_seconds)
                        * bucket_seconds,
                        "unixepoch",
                    ),
                )
            )
            rows = db.execute(
                select(
                    bucket.label("bucket"),
                    func.count(LogRecord.id),
                    func.sum(case((LogRecord.status >= 400, 1), else_=0)),
                )
                .group_by(bucket)
                .order_by(bucket)
            ).all()
            activity = [
                {
                    "timestamp": datetime.fromtimestamp(int(row[0]), tz=timezone.utc),
                    "count": int(row[1]),
                    "errors": int(row[2] or 0),
                }
                for row in rows
            ]

        levels = [
            {"name": name, "count": count}
            for name, count in db.execute(
                select(LogRecord.level, func.count(LogRecord.id)).group_by(LogRecord.level)
            ).all()
        ]
        services = [
            {"name": name, "count": count}
            for name, count in db.execute(
                select(LogRecord.service, func.count(LogRecord.id))
                .group_by(LogRecord.service)
                .order_by(func.count(LogRecord.id).desc())
            ).all()
        ]
        statuses = [
            {"name": str(name), "count": count}
            for name, count in db.execute(
                select(LogRecord.status, func.count(LogRecord.id))
                .group_by(LogRecord.status)
                .order_by(LogRecord.status)
            ).all()
        ]
        latency = [
            {
                "service": service,
                "average_ms": round(float(average), 2),
                "maximum_ms": int(maximum),
                "count": int(count),
            }
            for service, average, maximum, count in db.execute(
                select(
                    LogRecord.service,
                    func.avg(LogRecord.duration_ms),
                    func.max(LogRecord.duration_ms),
                    func.count(LogRecord.id),
                )
                .group_by(LogRecord.service)
                .order_by(func.avg(LogRecord.duration_ms).desc())
            ).all()
        ]
        return {
            "activity": activity,
            "levels": levels,
            "services": services,
            "http_statuses": statuses,
            "service_latency": latency,
        }
    finally:
        db.close()
