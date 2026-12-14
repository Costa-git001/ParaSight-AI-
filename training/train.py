"""Train the ParaSight AI YOLOv8-Medium detector.

Defaults reproduce the poster setup: YOLOv8m (COCO-pretrained, transfer learning), 640 px,
Google Colab Tesla T4. Augmentations are kept modest so parasite morphology is not distorted
(proposal section 3.5, step 5).

Usage
    python train.py --data ../datasets/parasight/data.yaml --epochs 100 --batch 16
"""
from __future__ import annotations

import argparse


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="../datasets/parasight/data.yaml")
    ap.add_argument("--model", default="yolov8m.pt", help="pretrained checkpoint (downloaded by Ultralytics)")
    ap.add_argument("--epochs", type=int, default=100)
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--batch", type=int, default=16, help="16 fits a 16 GB T4 at 640 px")
    ap.add_argument("--patience", type=int, default=25, help="early stopping patience")
    ap.add_argument("--project", default="runs/parasight")
    ap.add_argument("--name", default="yolov8m")
    ap.add_argument("--device", default=None, help="0 for first GPU, 'cpu' for CPU")
    ap.add_argument("--seed", type=int, default=42)
    args = ap.parse_args()

    from ultralytics import YOLO

    model = YOLO(args.model)
    model.train(
        data=args.data, epochs=args.epochs, imgsz=args.imgsz, batch=args.batch,
        patience=args.patience, project=args.project, name=args.name, device=args.device,
        seed=args.seed, deterministic=True, plots=True, exist_ok=True,
        # Microscopy-friendly augmentation: orientation is arbitrary on a slide, colour varies with
        # stain and lighting, but shape and size must stay realistic.
        fliplr=0.5, flipud=0.5, degrees=15.0, hsv_h=0.015, hsv_s=0.5, hsv_v=0.3,
        scale=0.3, translate=0.1, mosaic=1.0, mixup=0.0, shear=0.0, perspective=0.0,
    )
    print(f"Best weights: {model.trainer.best}")
    print("Next: python evaluate.py --weights", model.trainer.best)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
