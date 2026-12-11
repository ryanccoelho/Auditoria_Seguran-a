from fastapi import APIRouter

from app.schemas.dashboard_schema import DashboardCharts, DashboardSummary
from app.services.dashboard_service import get_charts, get_summary


router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def dashboard_summary():
    return get_summary()


@router.get("/charts", response_model=DashboardCharts)
def dashboard_charts():
    return get_charts()
