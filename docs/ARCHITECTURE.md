# Architecture

Diagrams use Mermaid (render on GitHub, in VS Code with a Mermaid extension, or at https://mermaid.live).

## 1. Context

```mermaid
flowchart LR
  student([Student / trainee]) -- upload, capture, virtual lab --> PS[ParaSight AI]
  reviewer([Lab supervisor / reviewer]) -- accept / reject, comments --> PS
  admin([Administrator]) -- deploy model, configure --> PS
  PS -- preliminary PDF report --> reviewer
  RF[(Roboflow Universe dataset<br/>CC BY 4.0)] -- training data --> COLAB[Google Colab T4<br/>YOLOv8m training]
  COLAB -- best.pt + model_card.json --> PS
  CDC[(CDC DPDx morphology)] -. reference content .-> PS
```

## 2. Components (logical layers)

```mermaid
flowchart TB
  subgraph Presentation["Presentation layer - React + Vite (browser, phone or desktop)"]
    A1[Analyse page<br/>upload / camera / ROI]
    A2[Result page<br/>boxes, scores, review]
    A3[3D explorer<br/>React Three Fiber]
    A4[Virtual lab<br/>canvas microscope]
    A5[History & About]
  end
  subgraph API["Application layer - FastAPI"]
    R1[routers/predictions.py]
    R2[routers/system.py]
    S1[image_utils<br/>validate, strip metadata, ROI, quality]
    S2[analysis<br/>binary + multi-class + threshold]
    S3[report<br/>annotated image, PDF]
  end
  subgraph AI["AI layer"]
    D1[YoloDetector<br/>Ultralytics YOLOv8m best.pt]
    D2[DemoDetector<br/>rule-based placeholder]
  end
  subgraph Data["Data layer"]
    DB[(SQLite / PostgreSQL<br/>SQLAlchemy)]
    FS[(File storage<br/>uploads/, reports/)]
    KB[shared/parasites.json]
  end
  A1 & A2 & A4 & A5 -->|HTTPS JSON / multipart| R1
  A3 & A5 --> KB
  R1 --> S1 --> S2 --> D1
  S2 -.no weights.-> D2
  R1 --> S3
  R1 --> DB
  R1 --> FS
  R2 --> KB
```

Design principles: each layer is a separate module with a documented interface (NFR-05). The detector is
behind a `Detector` protocol (dependency inversion), so the API, tests and UI do not change when the model is retrained
or replaced; tests inject a deterministic fake detector.

## 3. Sequence - analyse and review

```mermaid
sequenceDiagram
  actor U as Student
  participant W as Web app
  participant A as FastAPI
  participant M as YOLOv8m
  participant D as Database / storage
  actor R as Reviewer
  U->>W: choose/capture image, drag ROI
  W->>W: client checks (type, size)
  W->>A: POST /api/v1/predictions (file, roi_*)
  A->>A: decode with Pillow, verify format, strip EXIF, crop ROI, quality metrics
  A->>M: predict(crop, conf=0.10, iou=0.45, imgsz=640)
  M-->>A: boxes, classes, confidences
  A->>A: map boxes to original coords; threshold -> parasite_present / low_confidence
  A->>D: save image, prediction, model version
  A-->>W: 201 prediction JSON
  W->>U: boxes + scores + mapped 3D model
  R->>W: accept / reject (+ corrected class, comment)
  W->>A: POST /predictions/{id}/review
  A->>D: save review, update status
  R->>A: GET /reports/{id} -> PDF
```

## 4. Entity-relationship diagram

```mermaid
erDiagram
  MODEL_VERSIONS ||--o{ PREDICTIONS : produces
  IMAGES ||--|| PREDICTIONS : analysed_as
  PREDICTIONS ||--o{ REVIEWS : reviewed_by
  PREDICTIONS ||--o{ REPORTS : reported_in
  MODEL_VERSIONS {
    string model_version PK
    string model_name
    json supported_classes
    int input_size
    float threshold
    bool is_demo
    datetime deployed_at
  }
  IMAGES {
    uuid image_id PK
    string uploader_name
    string source
    string original_filename
    string storage_uri
    int image_width
    int image_height
    json roi_coordinates
    json quality
    datetime uploaded_at
  }
  PREDICTIONS {
    uuid prediction_id PK
    uuid image_id FK
    string model_version FK
    bool parasite_present
    string predicted_class
    float confidence_score
    json class_scores
    json detections
    bool low_confidence
    float processing_time_ms
    string status
    text message
    datetime created_at
  }
  REVIEWS {
    uuid review_id PK
    uuid prediction_id FK
    string reviewer_name
    string decision
    string corrected_class
    text comment
    datetime reviewed_at
  }
  REPORTS {
    uuid report_id PK
    uuid prediction_id FK
    uuid review_id
    string report_uri
    datetime generated_at
  }
```

## 5. Deployment

```mermaid
flowchart LR
  B[Browser / phone] -- HTTPS :443 --> P[Reverse proxy / nginx<br/>serves built React app]
  P -- /api --> U[Uvicorn + FastAPI container]
  U --> V[(Volume /data:<br/>SQLite, uploads, reports)]
  U --> W[(models/best.pt)]
```

## 6. Technology choices and justification

| Concern | Choice | Why |
|---|---|---|
| Detector | YOLOv8m (Ultralytics) | One-stage detector with strong accuracy/speed trade-off; returns location + class (needed to map detections to 3D models); transfer learning from COCO works with ~2k images; trains in about 1-2 h on a free Colab T4. "m" balances small-object recall (Cryptosporidium is ~5 µm) against latency. |
| API | FastAPI | Typed request/response models produce OpenAPI docs automatically; async file upload; Python shares the ML ecosystem. |
| Database | SQLAlchemy + SQLite (PostgreSQL ready) | Zero-setup for students; switch with one URL for production. Images stay on disk, the DB keeps references (proposal 4.7). |
| Reports | ReportLab | Pure-Python PDF generation, no headless browser needed. |
| Frontend | React + Vite | Component model, fast builds, large ecosystem; responsive layout replaces a separate mobile app. |
| 3D | three.js via React Three Fiber + drei | Declarative 3D in React, runs on WebGL in any modern browser including phones; models built procedurally from morphology data, so no asset licensing. |
| Packaging | Docker Compose, nginx | Reproducible one-command deployment; nginx serves static files and proxies the API. |
