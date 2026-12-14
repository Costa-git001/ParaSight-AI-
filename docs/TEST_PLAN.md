# Test plan

## 1. Automated tests

| Layer | Tool | Command | Count |
|---|---|---|---|
| Backend unit + integration (API through the real FastAPI app, temp SQLite DB, fake detector) | pytest | `cd backend && pytest -q` | 23 |
| Frontend unit (ROI/box geometry) | vitest | `cd frontend && npm test` | 4 |
| Data pipeline | manual script | see section 3 | - |

The API tests use a deterministic `FixedDetector` injected through `create_app(detector=...)`, so logic is tested
independently of model weights, plus one test of the real demo detector on a synthetic image.

## 2. Proposal test cases (Appendix A) -> evidence

| ID | Scenario | Expected | Automated test / manual step |
|---|---|---|---|
| TC-01 | Capture a clear microscope image | Preview shown | Manual: Analyse -> Phone camera / Webcam |
| TC-02 | Select image from gallery | Preview shown | Manual: Analyse -> browse |
| TC-03 | Select ROI and submit | ROI sent and stored; boxes in original coordinates | `test_tc03_roi_offsets_boxes_back_to_original`, `test_tc03_partial_roi_rejected` |
| TC-04 | Unsupported file type | Rejected with clear message | `test_tc04_unsupported_file_type_rejected`, `test_tc04_fake_extension_rejected` |
| TC-05 | Image above size limit | Rejected with size message | `test_tc05_oversized_image_rejected` |
| TC-06 | Valid image, API available | Prediction returned and displayed | `test_tc06_valid_image_returns_prediction` + browser E2E |
| TC-07 | Low model confidence | Marked for manual review | `test_tc07_low_confidence_flagged` |
| TC-08 | Network lost during upload | Error + retry, image kept | Manual: stop the API, click Analyse -> message "Cannot reach the ParaSight server..." and "Retry analysis" |
| TC-09 | Reviewer accepts | Decision + timestamp saved | `test_tc09_accept_review` |
| TC-10 | Reviewer rejects with comment | Rejection + comment saved | `test_tc10_reject_with_comment_and_correction` |
| TC-11 | Generate report | Contains image ref, prediction, confidence, review | `test_tc11_pdf_and_json_report` |
| TC-12 | Retrieve previous record | Correct image + details | `test_tc12_retrieve_previous_record_and_images` |
| TC-13 | 3D explorer: switch parasite and life stage | Model changes, features list updates | Manual |
| TC-14 | Click a diagnostic feature | Matching structure pulses on the model | Manual |
| TC-15 | Result maps to 3D model | Model of the top detection shown | Manual / E2E |
| TC-16 | Virtual lab end to end | Prep -> find & focus -> capture -> AI -> identify -> 3D | Manual / E2E |
| TC-17 | Delete record | Record, image and reports removed | `test_delete_removes_record_and_file` |
| TC-18 | Patient metadata in EXIF | Not stored | `test_exif_metadata_stripped` |

A browser end-to-end run (Chromium + Playwright) of TC-06, TC-09, TC-13..TC-16 was performed during development with
no console errors. Record your own run with screenshots for the report.

## 3. Data-pipeline checks
`prepare_dataset.py` prints `class_counts.json`; verify (a) no `dropped.duplicate` surprises, (b) every class has test
examples, (c) no Roboflow augmentation group appears in two splits:
```bash
python - <<'PY'
import csv, collections
g = collections.defaultdict(set)
for r in csv.DictReader(open('../datasets/parasight/dataset_register.csv')):
    g[r['file'].split('_jpg')[0]].add(r['split'])
print('groups in >1 split:', sum(len(v) > 1 for v in g.values()))
PY
```

## 3b. Training-pipeline smoke test (CPU, no GPU needed)
`scripts/make_synthetic_dataset.py` builds a tiny drawn dataset in the Roboflow export layout (including the stray
`ParasiteAI` class). Running prepare -> `train.py --model yolov8n.pt --epochs 3 --device cpu` -> `evaluate.py`, then
starting the API with `PARASIGHT_DETECTOR=yolo` and those weights, was verified during development: the model card
threshold was chosen on validation, the API loaded the YOLO weights (`is_demo_model: false`), returned detections
with and without an ROI, and produced a PDF report. The synthetic weights are meaningless and are not shipped.

## 4. Usability evaluation (proposal 3.9)
Participants: 5-8 students + 1-2 supervisors, told the system is not diagnostic. Tasks: (1) analyse a provided image
with an ROI, (2) explain the confidence score and low-confidence flag, (3) open the 3D model and name two diagnostic
features, (4) complete the virtual lab, (5) review a result and download the report. Measure completion, time,
errors; administer the System Usability Scale (SUS, 10 items); collect free-text feedback; log issues and fixes.

## 5. Model evaluation protocol
- Fixed seeded 70/15/15 split, grouped by source image (no augmentation leakage), frozen before training.
- Threshold chosen on **validation** (max mean F1) - never on test.
- Report on **test**: precision, recall, F1, mAP@50, mAP@50-95 overall and per class, confusion matrix
  (`evaluation/test/confusion_matrix*.png`), inference ms/image.
- Review every false negative and false positive image; note look-alike confusion (e.g. Entamoeba vs Giardia).
- Measure API latency (median, range) from `processing_time_ms` on your deployment.

## 6. Bug tracking
Use GitHub Issues with labels `bug`, `model`, `ui`, `api`; reference the issue in commit messages (`fix #12: ...`).
