# Requirements traceability

Requirements are those of the approved proposal (section 4.3/4.4), plus the poster objectives (P-xx).
"Test" refers to `backend/tests/` (pytest), `frontend/src/lib/*.test.js` (vitest) or a manual case in TEST_PLAN.md.

## Functional requirements

| ID | Requirement | Implementation | Test |
|---|---|---|---|
| FR-01 | Capture image with device camera | `Analyze.jsx`: phone camera input (`capture="environment"`), webcam via `getUserMedia` | Manual TC-01 |
| FR-02 | Upload from gallery | `Analyze.jsx` file input + drag-and-drop | Manual TC-02, `test_tc06_*` |
| FR-03 | Preview before submission | `RoiSelector.jsx` shows the image | Manual TC-01/02 |
| FR-04 | Crop / select ROI | `RoiSelector.jsx`, `geometry.displayRectToRoi`; server `parse_roi`, boxes mapped back to original coords | `test_tc03_*`, `test_roi_clamped_*`, `geometry.test.js` |
| FR-05 | Validate format, size, readability | client check in `Analyze.jsx`; server `load_and_validate` (Pillow decode, format allow-list, size and pixel limits) | `test_tc04_*`, `test_tc05_*` |
| FR-06 | Secure transmission | HTTPS terminated at nginx / hosting platform (DEPLOYMENT.md); CORS allow-list | Deployment checklist |
| FR-07 | Binary result + confidence | `analysis.summarise`: `parasite_present`, `confidence_score` | `test_tc06_*`, `test_no_detection_*` |
| FR-08 | Multi-class output for validated classes only | classes come from the loaded model (`model.names`) | `test_summarise_*` |
| FR-09 | Low-confidence warning | threshold from `model_card.json` (selected on validation split); `low_confidence` + message | `test_tc07_*` |
| FR-10 | Show original image and crop with prediction | `Result.jsx` (`ImageWithBoxes` draws ROI + boxes) | Manual TC-06 |
| FR-11 | Reviewer accepts/rejects + comment | `ReviewForm.jsx`, `POST /review`, optional reviewer token | `test_tc09_*`, `test_tc10_*`, `test_reviewer_token_enforced` |
| FR-12 | Save prediction linked to image and model version | `models.py` (Prediction -> ImageRecord, ModelVersion) | `test_tc12_*` |
| FR-13 | Preliminary report | `GET /reports/{id}` PDF/JSON (`report.py`) | `test_tc11_*` |
| FR-14 | Clear error messages | `api.js` maps network/HTTP errors to messages; retry keeps the image | Manual TC-08 |
| P-01 | Detect and localise 3 parasites | YOLOv8m (`training/`), `YoloDetector` | `evaluate.py` metrics |
| P-02 | Interactive 3D models with diagnostic features and life stages | `components/three/*`, `Explorer.jsx`, `shared/parasites.json` | Manual TC-13/14 |
| P-03 | Map detections to 3D models | `Result.jsx` (selected detection -> `ModelViewer`) | Manual TC-15 |
| P-04 | Virtual lab simulation | `VirtualLab.jsx`, `fieldRenderer.js` | Manual TC-16 |

## Non-functional requirements

| ID | Requirement | How it is met | Evidence |
|---|---|---|---|
| NFR-01 Usability | Simple flows for students | Three-step analyse flow, capture tips, responsive layout | Usability study (TEST_PLAN 4) |
| NFR-02 Performance | Measured latency | `processing_time_ms` stored per prediction, mean shown on dashboard | `/api/v1/stats` |
| NFR-03 Reliability | No lost image on failure | Image kept in the browser on error, "Retry analysis"; model failure returns 500 and removes partial files | Manual TC-08 |
| NFR-04 Security | HTTPS, access control | Reviewer token (constant-time compare), metadata stripping, no image content in logs, non-root container | `test_reviewer_token_enforced`, `test_exif_metadata_stripped` |
| NFR-05 Maintainability | Separate modules with interfaces | Layered packages, `Detector` protocol, typed schemas, OpenAPI docs | ARCHITECTURE.md |
| NFR-06 Portability | Runs on Android phones | Web app in mobile browsers (Chrome Android tested via responsive layout) | Manual |
| NFR-07 Explainable status | AI suggestion vs human-reviewed | `status`, review history, demo banner, "preliminary" labels | `test_tc09_*` |
| NFR-08 Data integrity | Prediction linked to image, model, review | Foreign keys, cascade delete | `test_delete_removes_record_and_file` |
