"""ParaSight AI backend - FastAPI application factory.

Run:  uvicorn app.main:app --reload --port 8000     (interactive API docs at /docs)
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import REPO_DIR, Settings, get_settings
from .db import Database
from .routers import predictions, system
from .services.detector import build_detector

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


def create_app(settings: Settings | None = None, detector=None) -> FastAPI:
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        settings.data_dir.mkdir(parents=True, exist_ok=True)
        app.state.db.create_all()
        yield

    app = FastAPI(title="ParaSight AI API", version="1.0.0", lifespan=lifespan,
                  description="AI-assisted parasite screening (Giardia, Entamoeba histolytica, Cryptosporidium). "
                              "Educational / screening-support prototype - not a diagnostic device.")
    app.state.settings = settings
    app.state.db = Database(settings.database_url)
    app.state.detector = detector or build_detector(settings.detector, settings.model_path, settings.model_card_path,
                                                    settings.iou_threshold, settings.min_report_conf, settings.conf_threshold)
    app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["*"], allow_headers=["*"])
    app.include_router(system.router)
    app.include_router(predictions.router)

    # Serve the built frontend (frontend/dist) from the same origin when it exists - single-container deploy.
    dist = Path(REPO_DIR / "frontend" / "dist")
    if dist.is_dir():
        app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

        @app.get("/{full_path:path}", include_in_schema=False)
        def spa(full_path: str):
            target = (dist / full_path).resolve()
            if full_path and target.is_file() and dist.resolve() in target.parents:
                return FileResponse(target)
            return FileResponse(dist / "index.html")

    return app


app = create_app()
