# Deployment and handover

## Environments
| Environment | How | URL |
|---|---|---|
| Development | `uvicorn app.main:app --reload` + `npm run dev` | http://localhost:5173 |
| Single server | `npm run build` then `uvicorn app.main:app --host 0.0.0.0 --port 8000` (API serves the built app) | http://host:8000 |
| Docker | `docker compose up --build -d` | http://host:8080 |

> Note: the Dockerfiles and compose file were written for this release but could not be built in the development
> environment (no Docker daemon). Run `docker compose up --build` once on your machine and fix any version pins before the demo.

## Configuration
All settings are environment variables - see `.env.example`. Important ones: `PARASIGHT_DETECTOR` (`auto`/`yolo`/`demo`),
`PARASIGHT_MODEL_PATH`, `PARASIGHT_CONF_THRESHOLD`, `PARASIGHT_MAX_UPLOAD_MB`, `PARASIGHT_DATABASE_URL`,
`PARASIGHT_CORS_ORIGINS`, `PARASIGHT_REVIEWER_TOKEN`. Use `PARASIGHT_DETECTOR=yolo` in production so the service
refuses to start without real weights instead of silently using the demo detector.

## Installing a trained model
1. Copy `best.pt` and `model_card.json` from `training/evaluation/` (or the Colab zip) to `backend/models/`.
2. Install ML dependencies: `pip install -r backend/requirements-ml.txt` (Docker image does this when `INSTALL_ML=true`).
3. Restart the API. Check `GET /api/v1/health` -> `"is_demo_model": false` and the expected `model_version`.

## Cloud deployment (free/low-cost options)
- **Any VM (e.g. a university server, AWS Lightsail, DigitalOcean):** install Docker, clone, add weights,
  `docker compose up -d`, put Caddy or nginx with Let's Encrypt in front for HTTPS (FR-06 / NFR-04).
- **Render / Railway / Fly.io:** deploy `backend/Dockerfile` as a web service with a persistent disk mounted at `/data`;
  build the frontend as a static site with `VITE_API_URL=https://<api-host>` and add that site's origin to
  `PARASIGHT_CORS_ORIGINS`.
- CPU inference with YOLOv8m at 640 px typically takes a few hundred ms per image; measure on your host and report it.

## Backups and retention
Back up the `/data` volume (SQLite DB + uploads + reports). Agree a retention period with the supervisor and delete
old records via the History page or `DELETE /api/v1/predictions/{id}`.

## Handover checklist
- [ ] Repository access transferred; README quick start verified on a clean machine
- [ ] `best.pt`, `model_card.json`, `metrics_test.json` and the dataset register archived with the dataset version
- [ ] Environment variables documented for the target host; reviewer token set and shared securely
- [ ] HTTPS enabled; CORS limited to the real frontend origin
- [ ] `pytest` and `npm test` pass; E2E smoke test (upload -> review -> report) done on the deployment
- [ ] Backup of `/data` scheduled; retention policy agreed
- [ ] SOURCES.md attribution included in the report and on the About page
- [ ] AGPL-3.0 implications of Ultralytics understood for any public hosting
