"""Prediction, review and report endpoints (proposal section 4.9)."""
from __future__ import annotations

import io
import logging
import time
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..deps import get_db, require_reviewer
from ..models import ImageRecord, ModelVersion, Prediction, Report, Review
from ..schemas import PredictionList, PredictionOut, ReviewIn, ReviewOut
from ..services.analysis import run_detection, summarise
from ..services.image_utils import ImageValidationError, assess_quality, load_and_validate, parse_roi
from ..services.report import annotate, build_pdf

log = logging.getLogger("parasight.api")
router = APIRouter(prefix="/api/v1", tags=["predictions"])
SOURCES = {"upload", "camera", "virtual_lab"}


def _ensure_model_row(db: Session, det) -> ModelVersion:
    row = db.get(ModelVersion, det.version)
    if row is None:
        row = ModelVersion(model_version=det.version, model_name=det.name, supported_classes=list(det.classes),
                           input_size=det.input_size, threshold=det.threshold, is_demo=det.is_demo)
        db.add(row)
        db.flush()
    return row


def _to_out(p: Prediction) -> PredictionOut:
    img, model = p.image, p.model
    base = f"/api/v1/predictions/{p.prediction_id}"
    return PredictionOut(
        prediction_id=p.prediction_id, image_id=img.image_id, status=p.status, parasite_present=p.parasite_present,
        predicted_class=p.predicted_class, confidence_score=p.confidence_score, class_scores=p.class_scores,
        detections=p.detections, low_confidence=p.low_confidence, message=p.message,
        model_version=p.model_version, is_demo_model=model.is_demo, threshold=model.threshold,
        processing_time_ms=p.processing_time_ms, image_width=img.image_width, image_height=img.image_height,
        roi=img.roi_coordinates, quality=img.quality, original_filename=img.original_filename,
        uploader_name=img.uploader_name, source=img.source, created_at=p.created_at,
        image_url=f"{base}/image", annotated_image_url=f"{base}/annotated", report_url=f"/api/v1/reports/{p.prediction_id}",
        reviews=[ReviewOut(review_id=r.review_id, reviewer_name=r.reviewer_name, decision=r.decision,
                           corrected_class=r.corrected_class, comment=r.comment, reviewed_at=r.reviewed_at) for r in p.reviews],
    )


def _get(db: Session, prediction_id: str) -> Prediction:
    p = db.get(Prediction, prediction_id)
    if p is None:
        raise HTTPException(status_code=404, detail="Prediction not found.")
    return p


@router.post("/predictions", response_model=PredictionOut, status_code=201)
async def create_prediction(
    request: Request,
    file: UploadFile = File(..., description="Microscope image (JPEG/PNG/BMP/TIFF/WebP)"),
    roi_x: float | None = Form(None), roi_y: float | None = Form(None),
    roi_width: float | None = Form(None), roi_height: float | None = Form(None),
    uploader_name: str | None = Form(None, max_length=120),
    source: str = Form("upload"),
    db: Session = Depends(get_db),
):
    settings, det = request.app.state.settings, request.app.state.detector
    if source not in SOURCES:
        raise HTTPException(status_code=422, detail=f"source must be one of {sorted(SOURCES)}")
    data = await file.read(int(settings.max_upload_mb * 1024 * 1024) + 1)
    try:
        img = load_and_validate(data, settings.max_upload_mb, settings.max_pixels)
        roi = parse_roi(img, roi_x, roi_y, roi_width, roi_height)
    except ImageValidationError as e:
        raise HTTPException(status_code=e.status_code, detail=str(e)) from None

    image_id = str(uuid.uuid4())
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    path = settings.upload_dir / f"{image_id}.png"
    img.save(path, format="PNG")  # re-encoded copy without metadata

    t0 = time.perf_counter()
    try:
        raw = run_detection(det, img, roi)
    except Exception:
        log.exception("Model inference failed")
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail="The model failed to analyse this image. Please retry.") from None
    elapsed = (time.perf_counter() - t0) * 1000
    result = summarise(raw, list(det.classes), det.threshold, img.width, img.height)

    model_row = _ensure_model_row(db, det)
    rec = ImageRecord(image_id=image_id, uploader_name=(uploader_name or None), source=source,
                      original_filename=(file.filename or None) and Path(file.filename).name[:255],
                      storage_uri=str(path), image_width=img.width, image_height=img.height,
                      roi_coordinates=roi.as_dict() if roi else None, quality=assess_quality(img))
    pred = Prediction(image_id=image_id, model_version=model_row.model_version, parasite_present=result.parasite_present,
                      predicted_class=result.predicted_class, confidence_score=result.confidence_score,
                      class_scores=result.class_scores, detections=result.detections, low_confidence=result.low_confidence,
                      processing_time_ms=round(elapsed, 1), status="pending_review", message=result.message)
    db.add_all([rec, pred])
    db.commit()
    db.refresh(pred)
    log.info("prediction %s model=%s class=%s ms=%.0f", pred.prediction_id, det.version, result.predicted_class, elapsed)
    return _to_out(pred)


@router.get("/predictions", response_model=PredictionList)
def list_predictions(status: str | None = Query(None), limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0),
                     db: Session = Depends(get_db)):
    q = select(Prediction).order_by(Prediction.created_at.desc())
    cq = select(func.count()).select_from(Prediction)
    if status:
        q, cq = q.where(Prediction.status == status), cq.where(Prediction.status == status)
    items = db.scalars(q.limit(limit).offset(offset)).all()
    return PredictionList(items=[_to_out(p) for p in items], total=db.scalar(cq) or 0)


@router.get("/predictions/{prediction_id}", response_model=PredictionOut)
def get_prediction(prediction_id: str, db: Session = Depends(get_db)):
    return _to_out(_get(db, prediction_id))


@router.get("/predictions/{prediction_id}/image")
def get_image(prediction_id: str, db: Session = Depends(get_db)):
    return FileResponse(_get(db, prediction_id).image.storage_uri, media_type="image/png")


@router.get("/predictions/{prediction_id}/annotated")
def get_annotated(prediction_id: str, db: Session = Depends(get_db)):
    p = _get(db, prediction_id)
    buf = io.BytesIO()
    annotate(Path(p.image.storage_uri), p.detections, p.image.roi_coordinates).save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(buf, media_type="image/png")


@router.post("/predictions/{prediction_id}/review", response_model=PredictionOut, dependencies=[Depends(require_reviewer)])
def review_prediction(prediction_id: str, body: ReviewIn, request: Request, db: Session = Depends(get_db)):
    p = _get(db, prediction_id)
    classes = set(request.app.state.detector.classes) | {"no_parasite_detected"}
    if body.corrected_class and body.corrected_class not in classes:
        raise HTTPException(status_code=422, detail=f"corrected_class must be one of {sorted(classes)}")
    db.add(Review(prediction_id=p.prediction_id, **body.model_dump()))
    p.status = body.decision
    verdict = f"corrected to {body.corrected_class}" if body.corrected_class else "AI suggestion " + body.decision
    p.message = f"Human-reviewed by {body.reviewer_name}: {verdict}."
    db.commit()
    db.refresh(p)
    return _to_out(p)


@router.delete("/predictions/{prediction_id}", status_code=204, dependencies=[Depends(require_reviewer)])
def delete_prediction(prediction_id: str, db: Session = Depends(get_db)):
    """Retention/deletion: removes the record, its reviews, reports and the stored image."""
    p = _get(db, prediction_id)
    img = p.image
    for r in db.scalars(select(Report).where(Report.prediction_id == prediction_id)):
        Path(r.report_uri).unlink(missing_ok=True)
        db.delete(r)
    Path(img.storage_uri).unlink(missing_ok=True)
    db.delete(img)
    db.commit()


@router.get("/reports/{prediction_id}")
def get_report(prediction_id: str, request: Request, format: str = Query("pdf", pattern="^(pdf|json)$"),
               db: Session = Depends(get_db)):
    p = _get(db, prediction_id)
    if format == "json":
        return {"report_type": "preliminary", "disclaimer": "Educational/screening support only - not a diagnosis.",
                "prediction": _to_out(p).model_dump(mode="json")}
    settings = request.app.state.settings
    out = settings.report_dir / f"{prediction_id}.pdf"
    annotated = annotate(Path(p.image.storage_uri), p.detections, p.image.roi_coordinates)
    build_pdf(p, p.image, p.model, p.reviews, annotated, out)
    db.add(Report(prediction_id=prediction_id, review_id=p.reviews[-1].review_id if p.reviews else None, report_uri=str(out)))
    db.commit()
    return FileResponse(out, media_type="application/pdf", filename=f"parasight_report_{prediction_id[:8]}.pdf")
