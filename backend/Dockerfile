# ParaSight AI backend. Build from the repository root:  docker build -f backend/Dockerfile -t parasight-api .
FROM python:3.11-slim
ARG INSTALL_ML=true
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PARASIGHT_DATA_DIR=/data
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt backend/requirements-ml.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt \
 && if [ "$INSTALL_ML" = "true" ]; then \
      pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu \
      && pip install --no-cache-dir "ultralytics>=8.3,<9"; fi
COPY shared/ shared/
COPY backend/app backend/app
COPY backend/models backend/models
WORKDIR /app/backend
RUN useradd -m parasight && mkdir -p /data && chown parasight /data
USER parasight
EXPOSE 8000
HEALTHCHECK CMD python -c "import urllib.request;urllib.request.urlopen('http://localhost:8000/api/v1/health')"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
