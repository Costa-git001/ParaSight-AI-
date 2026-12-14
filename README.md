# ParaSight AI

**AI-assisted parasite identification and interactive 3D microscopy learning system**


**Team:** John Nyongesa (SCT212-0710/2022) - mobile/web app and system integration ·
Micah Sagero (SCT212-0056/2023) - backend, database and quality assurance ·
Eugene Kipkoech (SCT212-0477/2023) - AI and computer vision. **Supervisor:** Mr Waweru.

ParaSight AI lets a student or laboratory trainee upload or capture a stool-microscopy image, detects
*Giardia lamblia*, *Entamoeba histolytica* and *Cryptosporidium* (oo)cysts with a **YOLOv8-Medium** model, shows each
detection with a bounding box, class and confidence, maps it to an **interactive 3D model** of the parasite (life-stage
toggle, clickable diagnostic features), keeps a **human reviewer** in the loop and produces a **preliminary PDF report**.
A **virtual laboratory** walks us through slide preparation, microscopy, AI analysis and 3D exploration.

> **Educational and screening-support prototype only.** It does not diagnose patients or recommend treatment. Every AI
> output is preliminary and must be confirmed by a qualified laboratory professional.

Every dataset, library, model, tool and asset, with its source URL and licence, is listed in **[SOURCES.md](SOURCES.md)**
(also shown in the app under *About & sources*).

---

## What is included

| Folder | Contents |
|---|---|
| `training/` | Colab notebook `ParaSight_YOLOv8m_Training.ipynb`, `download_dataset.py` (Roboflow), `prepare_dataset.py` (merge, de-duplicate, leakage-safe 70/15/15 split, dataset register), `train.py` (YOLOv8m), `evaluate.py` (held-out test metrics + model card) |
| `backend/` | FastAPI REST API: image validation, ROI cropping, quality checks, YOLOv8 inference, SQLite/PostgreSQL records, review workflow, PDF/JSON reports, 23 automated tests |
| `frontend/` | React + Vite web app (responsive, works on phones): upload / phone camera / webcam capture, ROI selection, results with boxes, review, history, 3D explorer (three.js / React Three Fiber), virtual lab |
| `shared/` | `parasites.json` (classes, life stages, diagnostic features from CDC DPDx) and `sources.json` (the source register) |
| `docs/` | Architecture (diagrams), API, requirements traceability, test plan, data dictionary, user manual, deployment & handover, ethics & limitations, model card template |
| `docker-compose.yml` | One-command deployment (API + nginx web) |

## Feature checklist

| Feature | Where |
|---|---|
| Upload, phone-camera and webcam capture, preview | Analyse image page |
| Region-of-interest crop (drag on image) | Analyse image page -> `roi_*` fields of `POST /api/v1/predictions` |
| File-type / size / readability validation, EXIF & GPS metadata stripped | `backend/app/services/image_utils.py` |
| Image-quality guidance (blur, darkness, over-exposure, glare) | same file, shown on the result page |
| YOLOv8m detection: class, confidence, bounding boxes; binary "parasite present" | `backend/app/services/detector.py`, `analysis.py` |
| Confidence threshold chosen on validation data; low-confidence flag | `training/evaluate.py` -> `model_card.json` |
| AI detection -> matching 3D model with life stages and diagnostic features | Result page, 3D explorer |
| Virtual lab: slide prep, microscope (stage, objectives, focus, light), AI analysis, identification quiz, 3D | Virtual lab page |
| Human review (accept / reject / corrected class / comment), optional reviewer token | Result page, `POST /review` |
| Prediction history, filters, deletion (retention) | History page, `DELETE /predictions/{id}` |
| Preliminary PDF and JSON report | `GET /api/v1/reports/{id}` |
| Model version recorded with every prediction | `model_versions` table |

---

## Quick start on Windows (easiest)

1. Install **Python 3.11** (https://www.python.org/downloads/, tick *Add python.exe to PATH*) and **Node.js LTS** (https://nodejs.org/).
2. Download the project (GitHub -> *Code* -> *Download ZIP*) and unzip it, e.g. to `C:\Users\<you>\Documents\ParaSight-AI-`.
3. Double-click **`start-windows.bat`** in that folder. The first run installs everything, then opens http://localhost:8000.

## Quick start (local, about 5 minutes)

Requirements: Python 3.10+ and Node.js 20+.

```bash
# 1. Backend API (port 8000)
cd backend
python -m venv .venv && source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
pip install -r requirements-ml.txt                       # only needed once you have trained weights
uvicorn app.main:app --reload --port 8000                # API docs: http://localhost:8000/docs

# 2. Frontend (port 5173, proxies /api to the backend)
cd ../frontend
npm install
npm run dev                                              # open http://localhost:5173
```

**Without trained weights** the API starts with a clearly-labelled **demo detector** (classical image processing, not
AI) so every screen can be tried. A red banner says so and every demo result is flagged for manual review.

**With the trained model:** copy `best.pt` and `model_card.json` from training into `backend/models/` and restart.
`GET /api/v1/health` will then report `"is_demo_model": false`.

### Single-server mode
`cd frontend && npm run build` - the API then also serves the built app at http://localhost:8000.

### Docker
```bash
docker compose up --build        # web on http://localhost:8080, API behind /api
```

## Training the model (Google Colab, T4 GPU)

1. Open `training/ParaSight_YOLOv8m_Training.ipynb` in Colab, select **Runtime -> T4 GPU**.
2. Upload this project zip (or clone your team repo) when the notebook asks.
3. Enter a free Roboflow API key (https://app.roboflow.com/settings/api). The notebook downloads
   [`muriungis-workspace/parasiteai`](https://universe.roboflow.com/muriungis-workspace/parasiteai) (CC BY 4.0).
4. Run all cells: prepare -> train (100 epochs, early stopping) -> evaluate on the untouched test split.
5. Download `parasight_model.zip` and unzip `best.pt` + `model_card.json` into `backend/models/`.

Command-line equivalent (any CUDA machine):
```bash
cd training && pip install -r requirements.txt
export ROBOFLOW_API_KEY=...
python download_dataset.py --version 1
python prepare_dataset.py --sources ../datasets/raw/parasiteai --out ../datasets/parasight
python train.py --data ../datasets/parasight/data.yaml
python evaluate.py --weights runs/parasight/yolov8m/weights/best.pt --version parasight-yolov8m-v1
```
Extra CC BY 4.0 datasets (Zenodo 7657731, ParasitoBank) can be added to `--sources`; class names are mapped in
`ALIASES` inside `prepare_dataset.py`.

**No performance figures are claimed by this repository.** Report the numbers that `evaluate.py` writes to
`evaluation/metrics_test.json` for your own training run.

## Tests

```bash
cd backend && pytest -q          # 23 API + unit tests (TC-03..TC-12 from the proposal)
cd frontend && npm test          # geometry/ROI unit tests
```
See [docs/TEST_PLAN.md](docs/TEST_PLAN.md) for the full plan, including usability and model-evaluation protocols.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) - context, component, sequence, ERD and deployment diagrams; technology justification
- [docs/API.md](docs/API.md) - endpoint reference with examples
- [docs/REQUIREMENTS_TRACEABILITY.md](docs/REQUIREMENTS_TRACEABILITY.md) - FR/NFR -> code -> test
- [docs/TEST_PLAN.md](docs/TEST_PLAN.md) - unit, integration, system, usability, model evaluation
- [docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md) - every stored field
- [docs/USER_MANUAL.md](docs/USER_MANUAL.md) - for students and reviewers
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) - environments, configuration, cloud deployment, handover checklist
- [docs/ETHICS_AND_LIMITATIONS.md](docs/ETHICS_AND_LIMITATIONS.md) - privacy, bias, safety, limitations, future work
- [docs/MODEL_CARD.md](docs/MODEL_CARD.md) - fill in after training
- [SOURCES.md](SOURCES.md) - datasets, libraries, tools, assets and licences

## Scope notes (how this build reconciles the project documents)

The approved full proposal describes an Android (Flutter) client with binary CNN classification; the short proposal and
the poster describe YOLOv8 detection, 3D visualisation and a virtual lab. This implementation delivers the union:

- **Detection instead of classification.** YOLOv8 returns boxes *and* classes, so the binary result
  (`parasite_present`) and the multi-class result come from one model. The user-selected ROI is still supported.
- **Responsive web app instead of a native Flutter app.** It runs in the phone browser, uses the phone camera
  (`capture="environment"`) and needs no app-store build. A Flutter client can call the same documented API later.
- **3D models are procedural** (built in code from CDC DPDx morphology) rather than Blender exports, so they are
  original work with no asset licensing questions; `.glb` models can be swapped in later.

## Licence

Project code: choose a licence with your supervisor (MIT suggested for coursework). Note that **Ultralytics YOLOv8 is
AGPL-3.0**: if you distribute or host the trained model publicly, the AGPL obligations apply (or obtain an Ultralytics
Enterprise licence). Dataset attribution (CC BY 4.0) is required - see SOURCES.md.
