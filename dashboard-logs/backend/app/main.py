import os
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Thread

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import engine
from app.database.models import Base
from app.routes import audit, dashboard, imports, logs
from app.services.log_processor import get_import_status, import_logs


PROJECT_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_LOG_FILE = PROJECT_ROOT / "data" / "ecommerce_ds_d9cd80e9436a.jsonl"


def _maybe_start_initial_import() -> None:
    status = get_import_status()
    if status["status"] in {"running", "completed"}:
        return
    source = Path(os.getenv("LOG_FILE_PATH", DEFAULT_LOG_FILE))
    if source.is_file():
        Thread(target=import_logs, args=(source,), daemon=True).start()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _maybe_start_initial_import()
    yield


app = FastAPI(
    title="Monitor de Logs",
    description="Dashboard de logs e auditoria para ambiente de e-commerce.",
    version="1.0.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(dashboard.router)
app.include_router(logs.router)
app.include_router(audit.router)
app.include_router(imports.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
