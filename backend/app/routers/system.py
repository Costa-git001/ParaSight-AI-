"""Health, model info, parasite knowledge base and dashboard statistics."""
from __future__ import annotations

import json

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..deps import get_db
from ..models import Prediction
from ..schemas import Health, ModelInfo, Stats

router = APIRouter(prefix="/api/v1", tags=["system"])


@router.get("/health", response_model=Health)
def health(request: Request):
    det = request.app.state.detector
    return Health(status="ok", model_loaded=not det.is_demo, model_version=det.version, is_demo_model=det.is_demo,
                  detector=type(det).__name__)


@router.get("/models/current", response_model=ModelInfo)
def current_model(request: Request):
    det = request.app.state.detector
    return ModelInfo(model_version=det.version, model_name=det.name, supported_classes=list(det.classes),
                     input_size=det.input_size, threshold=det.threshold, is_demo=det.is_demo)


@router.get("/parasites")
def parasites(request: Request):
    return json.loads(request.app.state.settings.parasites_path.read_text())


@router.get("/stats", response_model=Stats)
def stats(db: Session = Depends(get_db)):
    total = db.scalar(select(func.count()).select_from(Prediction)) or 0
    by_status = dict(db.execute(select(Prediction.status, func.count()).group_by(Prediction.status)).all())
    by_class = dict(db.execute(select(Prediction.predicted_class, func.count()).where(Prediction.parasite_present)
                               .group_by(Prediction.predicted_class)).all())
    return Stats(total=total, pending_review=by_status.get("pending_review", 0), accepted=by_status.get("accepted", 0),
                 rejected=by_status.get("rejected", 0),
                 parasite_present=db.scalar(select(func.count()).where(Prediction.parasite_present)) or 0,
                 by_class=by_class, mean_processing_time_ms=db.scalar(select(func.avg(Prediction.processing_time_ms))))
