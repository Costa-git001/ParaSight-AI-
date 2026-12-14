# Data dictionary

Database: SQLite file `backend/data/parasight.db` by default (`PARASIGHT_DATABASE_URL` for PostgreSQL).
Timestamps are stored in UTC. Images are stored as metadata-free PNG files in `data/uploads/`; the database keeps a
reference (`storage_uri`), never the image bytes.

## model_versions
| Field | Type | Description |
|---|---|---|
| model_version (PK) | string | e.g. `parasight-yolov8m-v1`; demo detector: `demo-heuristic-0 (NOT A TRAINED MODEL)` |
| model_name | string | Human-readable model description |
| supported_classes | JSON list | Class labels the model can output |
| input_size | int | Inference image size (px) |
| threshold | float 0-1 | Confidence threshold for `parasite_present` |
| is_demo | bool | True for the rule-based placeholder |
| deployed_at | datetime | First time this version served a prediction |

## images
| Field | Type | Description / validation |
|---|---|---|
| image_id (PK) | UUID | Generated server-side |
| uploader_name | string <=120, nullable | Display name; must not identify a patient |
| source | enum | `upload`, `camera`, `virtual_lab` |
| original_filename | string <=255, nullable | Base name only (path components removed) |
| storage_uri | string | Path of the stored PNG |
| image_width, image_height | int | Pixels after EXIF orientation |
| roi_coordinates | JSON `{x,y,width,height}` nullable | Pixel coordinates, origin top-left, clamped to the image; null = full image |
| quality | JSON | `blur_score` (variance of Laplacian), `brightness` (0-255 mean), `glare_fraction`, `warnings[]` |
| uploaded_at | datetime | |

## predictions
| Field | Type | Description |
|---|---|---|
| prediction_id (PK) | UUID | |
| image_id (FK) | UUID | Cascade delete |
| model_version (FK) | string | Model that produced the result |
| parasite_present | bool | Best detection confidence >= threshold |
| predicted_class | string | Top class, or `no_parasite_detected` |
| confidence_score | float 0-1, nullable | Top detection confidence (null when nothing detected) - a model score, not a probability of infection |
| class_scores | JSON | Max confidence per class |
| detections | JSON list | `{class_name, confidence, bbox[x1,y1,x2,y2] px, bbox_norm[0-1], above_threshold}` |
| low_confidence | bool | Detections exist but none reach the threshold |
| processing_time_ms | float | Model inference time |
| status | enum | `pending_review`, `accepted`, `rejected` |
| message | text | Explanation shown to the user |
| created_at | datetime | |

## reviews
| Field | Type | Description |
|---|---|---|
| review_id (PK) | UUID | |
| prediction_id (FK) | UUID | |
| reviewer_name | string <=120 | |
| decision | enum | `accepted`, `rejected` |
| corrected_class | string nullable | A model class or `no_parasite_detected` |
| comment | text <=2000 nullable | No patient identifiers |
| reviewed_at | datetime | |

## reports
| Field | Type | Description |
|---|---|---|
| report_id (PK) | UUID | |
| prediction_id (FK) | UUID | |
| review_id | UUID nullable | Latest review at generation time |
| report_uri | string | Path of the generated PDF in `data/reports/` |
| generated_at | datetime | |

## Training artefacts
| File | Description |
|---|---|
| `datasets/parasight/data.yaml` | Canonical class list: 0 cryptosporidium, 1 entamoeba_histolytica, 2 giardia |
| `datasets/parasight/dataset_register.csv` | file, source, original_path, sha1, split, n_boxes, classes |
| `datasets/parasight/class_counts.json` | images per split, boxes per class per split, dropped items |
| `evaluation/metrics_test.json` | Test-split metrics |
| `evaluation/model_card.json` | Read by the API: model_version, supported_classes, input_size, threshold |
