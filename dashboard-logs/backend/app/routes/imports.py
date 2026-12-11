import os
from pathlib import Path
from threading import Thread

from fastapi import APIRouter, HTTPException

from app.services.log_processor import get_import_status, import_logs


router = APIRouter(prefix="/api/import", tags=["import"])
PROJECT_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_LOG_FILE = PROJECT_ROOT / "data" / "ecommerce_ds_d9cd80e9436a.jsonl"
IMPORT_LOCK = False


def _run_import(source_file: Path) -> None:
    global IMPORT_LOCK
    try:
        import_logs(source_file)
    finally:
        IMPORT_LOCK = False


@router.get("/status")
def import_status():
    return get_import_status()


@router.post("/start", status_code=202)
def start_import():
    global IMPORT_LOCK
    if IMPORT_LOCK or get_import_status()["status"] == "running":
        raise HTTPException(status_code=409, detail="Importação já está em andamento")
    source = Path(os.getenv("LOG_FILE_PATH", DEFAULT_LOG_FILE))
    if not source.is_file():
        raise HTTPException(status_code=404, detail=f"Arquivo de logs não encontrado: {source}")
    IMPORT_LOCK = True
    Thread(target=_run_import, args=(source,), daemon=True).start()
    return {"status": "accepted", "source_file": str(source)}
