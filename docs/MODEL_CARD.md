# Model card - ParaSight AI detector (fill in after training)

| Item | Value |
|---|---|
| Model version | `parasight-yolov8m-v1` (from `evaluation/model_card.json`) |
| Architecture | Ultralytics YOLOv8m, COCO-pretrained, fine-tuned |
| Classes | cryptosporidium, entamoeba_histolytica, giardia |
| Training data | Roboflow Universe `muriungis-workspace/parasiteai` vX (CC BY 4.0) [+ supplementary sets] |
| Split | 70/15/15, seed 42, grouped by source image; counts from `class_counts.json` |
| Training setup | 640 px, batch 16, up to 100 epochs, patience 25, Colab Tesla T4 |
| Threshold | ____ (max mean F1 on validation) |
| Test precision / recall / F1 | ____ / ____ / ____ |
| Test mAP@50 / mAP@50-95 | ____ / ____ |
| Per-class results | paste from `metrics_test.json` |
| Inference time | ____ ms/image (GPU) ; ____ ms (CPU API, median) |
| Known failure modes | e.g. Entamoeba vs Giardia confusion, debris/yeast false positives, small oocysts at low magnification |
| Intended use | Education and screening support with human review - not diagnosis |
| Licence | Weights derived from AGPL-3.0 Ultralytics checkpoint; training data CC BY 4.0 |
