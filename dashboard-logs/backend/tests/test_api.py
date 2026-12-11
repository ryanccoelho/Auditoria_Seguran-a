from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_dashboard_summary_uses_imported_data():
    response = client.get("/api/dashboard/summary")

    assert response.status_code == 200
    payload = response.json()
    assert payload["total_records"] == 100_000
    assert payload["level_counts"] == {"INFO": 92_121, "WARN": 6_168, "ERROR": 1_711}
    assert payload["services_count"] == 7


def test_log_filters_and_pagination():
    response = client.get(
        "/api/logs",
        params={"page": 1, "page_size": 25, "level": "WARN", "status": 401},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 1_713
    assert len(payload["items"]) == 25
    assert all(item["level"] == "WARN" for item in payload["items"])
    assert all(item["status"] == 401 for item in payload["items"])


def test_audit_events_have_related_records():
    response = client.get("/api/audit/events")

    assert response.status_code == 200
    events = response.json()
    assert events
    assert all(event["reason"] for event in events)
    assert all(event["related_ids"] for event in events)
    assert all(event["detected_at"] for event in events)


def test_log_options_are_real_values():
    response = client.get("/api/logs/options")

    assert response.status_code == 200
    payload = response.json()
    assert payload["levels"] == ["ERROR", "INFO", "WARN"]
    assert payload["services"] == [
        "api-gateway",
        "auth-service",
        "catalog-api",
        "checkout-service",
        "inventory-worker",
        "payment-gateway",
        "waf-edge",
    ]
