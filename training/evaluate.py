"""Evaluate trained weights on the held-out TEST split and write a model card for the backend.

Outputs (in --out):
  metrics_test.json   overall + per-class precision, recall, F1, mAP@50, mAP@50-95
  model_card.json     model version, class list, input size and the confidence threshold the API uses
  confusion_matrix*.png and PR/F1 curves (written by Ultralytics into the run folder)

The confidence threshold is chosen on the VALIDATION split (max mean F1) - never on test -
as required by proposal section 3.6.

Usage
    python evaluate.py --weights runs/parasight/yolov8m/weights/best.pt --data ../datasets/parasight/data.yaml
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
from pathlib import Path


def per_class(metrics, names):
    box = metrics.box
    rows = {}
    for i, cls_idx in enumerate(box.ap_class_index):
        p, r = float(box.p[i]), float(box.r[i])
        rows[names[int(cls_idx)]] = {
            "precision": round(p, 4), "recall": round(r, 4),
            "f1": round(2 * p * r / (p + r), 4) if p + r else 0.0,
            "map50": round(float(box.ap50[i]), 4), "map50_95": round(float(box.ap[i]), 4),
        }
    return rows


def best_threshold(val_metrics, default=0.25):
    try:
        import numpy as np
        box = val_metrics.box
        f1 = np.asarray(box.f1_curve).mean(0)
        px = np.asarray(box.px)
        return round(float(px[int(f1.argmax())]), 3)
    except Exception:  # older/newer Ultralytics without curve attributes
        return default


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--weights", required=True)
    ap.add_argument("--data", default="../datasets/parasight/data.yaml")
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--out", default="evaluation")
    ap.add_argument("--version", default=None, help="model version label, e.g. parasight-yolov8m-v1")
    ap.add_argument("--model-name", default="YOLOv8m (Ultralytics) fine-tuned")
    args = ap.parse_args()

    from ultralytics import YOLO

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    model = YOLO(args.weights)
    names = model.names

    val = model.val(data=args.data, split="val", imgsz=args.imgsz, plots=False, project=str(out), name="val", exist_ok=True)
    threshold = best_threshold(val)
    test = model.val(data=args.data, split="test", imgsz=args.imgsz, plots=True, project=str(out), name="test", exist_ok=True)

    p, r = float(test.box.mp), float(test.box.mr)
    result = {
        "split": "test",
        "overall": {"precision": round(p, 4), "recall": round(r, 4),
                    "f1": round(2 * p * r / (p + r), 4) if p + r else 0.0,
                    "map50": round(float(test.box.map50), 4), "map50_95": round(float(test.box.map), 4)},
        "per_class": per_class(test, names),
        "speed_ms_per_image": {k: round(v, 2) for k, v in test.speed.items()},
    }
    (out / "metrics_test.json").write_text(json.dumps(result, indent=2))

    version = args.version or f"parasight-yolov8m-{dt.date.today():%Y%m%d}"
    card = {
        "model_version": version, "model_name": args.model_name,
        "supported_classes": [names[i] for i in sorted(names)], "input_size": args.imgsz,
        "threshold": threshold, "threshold_selected_on": "validation split, max mean F1",
        "test_metrics": result["overall"], "created_at": dt.datetime.now(dt.timezone.utc).isoformat(),
    }
    (out / "model_card.json").write_text(json.dumps(card, indent=2))
    print(json.dumps(result, indent=2))
    print(f"\nCopy {args.weights} -> backend/models/best.pt and {out/'model_card.json'} -> backend/models/model_card.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
