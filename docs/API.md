# API reference

Base URL: `http://localhost:8000` (development). Interactive OpenAPI docs: `/docs` (Swagger UI) and `/redoc`.
All responses are JSON unless stated. Errors return `{"detail": "<human-readable message>"}`.

| Method & path | Purpose | Notes |
|---|---|---|
| `GET /api/v1/health` | Service and model status | `is_demo_model` is `true` until `best.pt` is installed |
| `GET /api/v1/models/current` | Active model version, classes, input size, threshold | |
| `GET /api/v1/parasites` | Parasite knowledge base (`shared/parasites.json`) | |
| `GET /api/v1/stats` | Dashboard counts | |
| `POST /api/v1/predictions` | Upload image (+ optional ROI) and analyse | multipart, 201 |
| `GET /api/v1/predictions?status=&limit=&offset=` | List records, newest first | `status`: pending_review, accepted, rejected |
| `GET /api/v1/predictions/{id}` | One prediction record | |
| `GET /api/v1/predictions/{id}/image` | Stored image (PNG, metadata stripped) | |
| `GET /api/v1/predictions/{id}/annotated` | Image with boxes and ROI drawn | |
| `POST /api/v1/predictions/{id}/review` | Human review | needs `X-Reviewer-Token` if `PARASIGHT_REVIEWER_TOKEN` is set |
| `DELETE /api/v1/predictions/{id}` | Delete record, image and reports | same token rule, 204 |
| `GET /api/v1/reports/{id}?format=pdf|json` | Preliminary report | PDF by default |

## POST /api/v1/predictions

Form fields:

| Field | Type | Required | Description |
|---|---|---|---|
| `file` | file | yes | JPEG, PNG, BMP, TIFF or WebP, at most `PARASIGHT_MAX_UPLOAD_MB` (10 MB) |
| `roi_x`, `roi_y`, `roi_width`, `roi_height` | number | all four or none | Region of interest in original-image pixels; minimum 32 px; clamped to the image |
| `uploader_name` | string | no | Display name only - no patient identifiers |
| `source` | string | no | `upload` (default), `camera` or `virtual_lab` |

```bash
curl -F "file=@slide.jpg" -F roi_x=100 -F roi_y=80 -F roi_width=400 -F roi_height=300 \
     http://localhost:8000/api/v1/predictions
```

Response (abridged):
```json
{
  "prediction_id": "6f0c...", "image_id": "a1b2...", "status": "pending_review",
  "parasite_present": true, "predicted_class": "giardia", "confidence_score": 0.87,
  "class_scores": {"cryptosporidium": 0.0, "entamoeba_histolytica": 0.21, "giardia": 0.87},
  "detections": [{"class_name": "giardia", "confidence": 0.87, "bbox": [212.0, 140.5, 301.0, 266.0],
                  "bbox_norm": [0.33, 0.29, 0.47, 0.55], "above_threshold": true}],
  "low_confidence": false,
  "message": "1 structure(s) detected; most likely giardia (87%). Preliminary result - awaiting human review.",
  "model_version": "parasight-yolov8m-v1", "is_demo_model": false, "threshold": 0.42,
  "processing_time_ms": 183.4, "image_width": 640, "image_height": 480,
  "roi": {"x": 100, "y": 80, "width": 400, "height": 300},
  "quality": {"blur_score": 812.3, "brightness": 171.2, "glare_fraction": 0.0, "warnings": []},
  "image_url": "/api/v1/predictions/6f0c.../image", "annotated_image_url": "...", "report_url": "/api/v1/reports/6f0c...",
  "reviews": []
}
```

Decision logic: detections below `PARASIGHT_MIN_REPORT_CONF` (0.10) are discarded. If the best detection is at or above
the model threshold, `parasite_present=true`; if detections exist but all are below it, `low_confidence=true` and the
message asks for manual review; if nothing is detected, `predicted_class="no_parasite_detected"`, `confidence_score=null`.

Errors: `400` bad ROI / too small, `413` file or resolution too large, `415` unsupported or corrupted file,
`422` invalid form value, `500` model failure (image is not stored).

## POST /api/v1/predictions/{id}/review

```json
{"reviewer_name": "Lab supervisor", "decision": "rejected", "corrected_class": "entamoeba_histolytica",
 "comment": "Round cyst, 4 nuclei with central karyosomes"}
```
`decision`: `accepted` | `rejected`. `corrected_class` must be a model class or `no_parasite_detected`.
Returns the updated prediction (status becomes the decision; the full review history is kept).
