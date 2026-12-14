"""Turns raw detections into the stored/returned prediction (binary + multi-class + confidence logic)."""
from __future__ import annotations

from dataclasses import dataclass

from PIL import Image

from .detector import Detector, RawDetection
from .image_utils import ROI

NO_PARASITE = "no_parasite_detected"


@dataclass
class AnalysisResult:
    detections: list[dict]
    parasite_present: bool
    predicted_class: str
    confidence_score: float | None
    class_scores: dict[str, float]
    low_confidence: bool
    message: str


def run_detection(detector: Detector, img: Image.Image, roi: ROI | None) -> list[RawDetection]:
    """Detect on the ROI crop (if any) and map boxes back to original-image coordinates."""
    if roi is None:
        return detector.detect(img)
    crop = img.crop((roi.x, roi.y, roi.x + roi.width, roi.y + roi.height))
    dets = detector.detect(crop)
    for d in dets:
        d.x1 += roi.x
        d.x2 += roi.x
        d.y1 += roi.y
        d.y2 += roi.y
    return dets


def summarise(dets: list[RawDetection], classes: list[str], threshold: float, width: int, height: int) -> AnalysisResult:
    dets = sorted(dets, key=lambda d: d.confidence, reverse=True)
    det_dicts = [{
        "class_name": d.class_name, "confidence": round(d.confidence, 4),
        "bbox": [round(v, 1) for v in (d.x1, d.y1, d.x2, d.y2)],
        "bbox_norm": [round(d.x1 / width, 5), round(d.y1 / height, 5), round(d.x2 / width, 5), round(d.y2 / height, 5)],
        "above_threshold": d.confidence >= threshold,
    } for d in dets]
    class_scores = {c: 0.0 for c in classes}
    for d in dets:
        class_scores[d.class_name] = max(class_scores.get(d.class_name, 0.0), round(d.confidence, 4))

    if not dets:
        return AnalysisResult(det_dicts, False, NO_PARASITE, None, class_scores, False,
                              "No parasite structures detected by the model. A negative AI result does not rule out "
                              "infection - confirm with qualified microscopy.")
    top = dets[0]
    present = top.confidence >= threshold
    low = not present
    n = sum(1 for d in dets if d.confidence >= threshold)
    if low:
        msg = (f"Low confidence - manual review required. Best candidate: {top.class_name} "
               f"({top.confidence:.0%}), below the {threshold:.0%} threshold.")
    else:
        msg = f"{n} structure(s) detected; most likely {top.class_name} ({top.confidence:.0%}). Preliminary result - awaiting human review."
    return AnalysisResult(det_dicts, present, top.class_name, round(top.confidence, 4), class_scores, low, msg)
