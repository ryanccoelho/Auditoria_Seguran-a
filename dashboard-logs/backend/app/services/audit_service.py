from collections import defaultdict
from datetime import datetime, timedelta, timezone
from hashlib import sha256

from sqlalchemy import func, select

from app.database.connection import SessionLocal
from app.database.models import LogRecord


WINDOW = timedelta(minutes=5)
THRESHOLDS = {
    "auth_failures": 5,
    "http_forbidden": 10,
    "service_errors": 25,
    "ip_requests": 100,
    "payment_failures": 3,
    "stock_failures": 3,
}


def _window_groups(rows, key_func, threshold: int):
    groups = defaultdict(list)
    for row in rows:
        groups[key_func(row)].append(row)
    findings = []
    for key, items in groups.items():
        items.sort(key=lambda item: item.timestamp)
        left = 0
        for right, item in enumerate(items):
            while item.timestamp - items[left].timestamp > WINDOW:
                left += 1
            window = items[left : right + 1]
            if len(window) >= threshold:
                findings.append((key, window))
                break
    return findings


def _event(
    occurrence_type: str,
    severity: str,
    service: str,
    items,
    reason: str,
    client_ip: str | None = None,
    user_id: str | None = None,
) -> dict:
    ids = [item.id for item in items]
    stable = f"{occurrence_type}:{service}:{client_ip}:{user_id}:{items[0].timestamp.isoformat()}"
    return {
        "id": sha256(stable.encode()).hexdigest()[:16],
        "detected_at": items[0].timestamp,
        "occurrence_type": occurrence_type,
        "severity": severity,
        "service": service,
        "client_ip": client_ip,
        "user_id": user_id,
        "event_count": len(items),
        "reason": reason,
        "related_ids": ids,
    }


def get_audit_events() -> list[dict]:
    db = SessionLocal()
    try:
        rows = db.scalars(select(LogRecord).order_by(LogRecord.timestamp)).all()
        findings = []

        auth = [row for row in rows if row.event == "authentication_failed"]
        for ip, items in _window_groups(auth, lambda row: row.client_ip, THRESHOLDS["auth_failures"]):
            findings.append(
                _event(
                    "auth_failures",
                    "high",
                    "auth-service",
                    items,
                    f"{len(items)} falhas de autenticação ocorreram em uma janela de 5 minutos.",
                    client_ip=ip,
                    user_id=items[0].user_id,
                )
            )

        forbidden = [row for row in rows if row.status in (401, 403)]
        for ip, items in _window_groups(forbidden, lambda row: row.client_ip, THRESHOLDS["http_forbidden"]):
            findings.append(
                _event(
                    "repeated_http_denials",
                    "high",
                    items[0].service,
                    items,
                    f"{len(items)} respostas 401/403 ocorreram em uma janela de 5 minutos.",
                    client_ip=ip,
                    user_id=items[0].user_id,
                )
            )

        errors = [row for row in rows if row.status >= 500 or row.level == "ERROR"]
        for service, items in _window_groups(errors, lambda row: row.service, THRESHOLDS["service_errors"]):
            findings.append(
                _event(
                    "service_error_cluster",
                    "medium",
                    service,
                    items,
                    f"{len(items)} erros do serviço ocorreram em uma janela de 5 minutos.",
                )
            )

        for ip, items in _window_groups(rows, lambda row: row.client_ip, THRESHOLDS["ip_requests"]):
            findings.append(
                _event(
                    "high_request_volume",
                    "medium",
                    items[0].service,
                    items,
                    f"{len(items)} requisições do mesmo IP ocorreram em uma janela de 5 minutos.",
                    client_ip=ip,
                    user_id=items[0].user_id,
                )
            )

        payment_failures = [row for row in rows if row.service == "payment-gateway" and row.status >= 400]
        for user, items in _window_groups(
            payment_failures, lambda row: row.user_id, THRESHOLDS["payment_failures"]
        ):
            findings.append(
                _event(
                    "payment_failures",
                    "high",
                    "payment-gateway",
                    items,
                    f"{len(items)} falhas de pagamento para o mesmo usuário ocorreram em 5 minutos.",
                    client_ip=items[0].client_ip,
                    user_id=user,
                )
            )

        stock_failures = [
            row for row in rows if row.service == "inventory-worker" and row.event in {"insufficient_stock", "stock_released"}
        ]
        for user, items in _window_groups(stock_failures, lambda row: row.user_id, THRESHOLDS["stock_failures"]):
            findings.append(
                _event(
                    "stock_anomalies",
                    "medium",
                    "inventory-worker",
                    items,
                    f"{len(items)} eventos recorrentes de estoque para o mesmo usuário ocorreram em 5 minutos.",
                    client_ip=items[0].client_ip,
                    user_id=user,
                )
            )

        suspicious = [
            row
            for row in rows
            if "etc/passwd" in row.route or "OR 1=1" in row.route.upper() or row.event == "request_blocked"
        ]
        for ip, items in _window_groups(suspicious, lambda row: row.client_ip, 1):
            findings.append(
                _event(
                    "suspicious_request_pattern",
                    "high",
                    items[0].service,
                    items,
                    "Rota com padrão de tentativa de acesso indevido ou evento bloqueado pelo WAF.",
                    client_ip=ip,
                    user_id=items[0].user_id,
                )
            )

        findings.sort(key=lambda item: item["detected_at"], reverse=True)
        return findings
    finally:
        db.close()


def get_audit_summary(events: list[dict]) -> dict:
    severity = defaultdict(int)
    types = defaultdict(int)
    for event in events:
        severity[event["severity"]] += 1
        types[event["occurrence_type"]] += 1
    return {
        "total_events": len(events),
        "by_severity": dict(severity),
        "by_type": dict(types),
    }
