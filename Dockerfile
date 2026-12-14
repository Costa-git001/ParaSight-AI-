# Single-container image for cloud hosting (Render, Railway, Fly.io): builds the web app and serves it from the API.
# Uses the demo detector unless trained weights are present AND INSTALL_ML=true (needs >=2 GB RAM for PyTorch).
FROM node:22-alpine AS web
WORKDIR /src
COPY shared/ shared/
COPY frontend/package.json frontend/package-lock.json frontend/
RUN cd frontend && npm ci --no-audit --no-fund
COPY frontend/ frontend/
RUN cd frontend && npm run build

FROM python:3.11-slim
ARG INSTALL_ML=false
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PARASIGHT_DATA_DIR=/data PORT=8000
WORKDIR /app
COPY backend/requirements.txt backend/requirements-ml.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt \
 && if [ "$INSTALL_ML" = "true" ]; then apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 \
      && rm -rf /var/lib/apt/lists/* && pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu \
      && pip install --no-cache-dir "ultralytics>=8.3,<9"; fi
COPY shared/ shared/
COPY backend/app backend/app
COPY backend/models backend/models
COPY --from=web /src/frontend/dist frontend/dist
WORKDIR /app/backend
RUN useradd -m parasight && mkdir -p /data && chown parasight /data
USER parasight
EXPOSE 8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
