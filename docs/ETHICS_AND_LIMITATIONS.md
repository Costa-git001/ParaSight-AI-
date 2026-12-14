# Ethics, privacy, limitations and future work

## Intended use
Education and first-pass screening support for students and trainees, with a human reviewer. Not a medical device;
no diagnosis, treatment advice or parasite-burden estimate.

## Privacy and security
- Uploaded images are re-encoded to PNG, which strips EXIF/GPS and other metadata (tested).
- No patient identifiers are requested; the UI warns users not to include them in images, names, file names or comments.
- Image contents are never logged; logs hold IDs, class and timing only.
- Optional reviewer token protects review and deletion; deletion removes the image and reports (right to erasure /
  retention policy). HTTPS is required in deployment.
- Kenya's Data Protection Act (2019) applies if real patient material is ever used: obtain institutional and ethics
  approval first and process only de-identified images.

## Data licensing and attribution
Training data is CC BY 4.0 (attribution required). CDC DPDx text is public domain with attribution; some DPDx images
belong to third parties. Ultralytics YOLOv8 is AGPL-3.0. Details in SOURCES.md.

## Bias and generalisation risks
- Public images come from a limited set of laboratories, microscopes, stains and cameras; performance can drop on
  other setups (domain shift). Validate locally before relying on results.
- Small dataset (about 2k images) and class imbalance; Entamoeba vs Giardia confusion is expected for round/oval look-alikes.
- E. histolytica cannot be distinguished from E. dispar/E. moshkovskii by morphology; the label is "E. histolytica"
  as in the dataset, which overstates specificity.
- Confidence scores are not calibrated probabilities.
- The demo detector is rule-based and is not evidence of model performance.

## System limitations
- 3D models are educational procedural illustrations based on published morphology, not volumetric reconstructions of
  the user's specimen (the original short proposal's z-stack reconstruction is future work).
- The virtual lab draws its own fields; a model trained on real micrographs may not recognise them reliably.
- Web app instead of a native Android app; offline use is not supported.
- SQLite suits a single server; use PostgreSQL for concurrent multi-user deployments.

## Future work
1. Collect locally captured, ethically approved images from Kenyan teaching labs; fine-tune and report per-site metrics.
2. Probability calibration (temperature scaling) and per-class thresholds.
3. More classes (Ascaris, hookworm, Trichuris eggs - e.g. Chula/ICIP 2022 data) and a "debris/look-alike" class.
4. Z-stack upload and 3D volume rendering of real specimens.
5. Authentication with roles (student, reviewer, admin) and audit logs; PWA offline queue; Flutter client on the same API.
6. On-device inference (YOLOv8n exported to TFLite/ONNX) for low-connectivity settings.
7. Usability study with SUS scoring and iteration; model monitoring of reviewer disagreement rate.

## Sustainability
Runs on CPU, open-source stack, free Colab training; the documented API allows other institutions to reuse the model
server with their own clients.
