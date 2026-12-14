"""Runtime configuration, read once from environment variables (12-factor style)."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_DIR = BACKEND_DIR.parent


def _env_list(name: str, default: str) -> list[str]:
    return [v.strip() for v in os.environ.get(name, default).split(",") if v.strip()]


@dataclass(frozen=True)
class Settings:
    data_dir: Path = field(default_factory=lambda: Path(os.environ.get("PARASIGHT_DATA_DIR", BACKEND_DIR / "data")))
    model_path: Path = field(default_factory=lambda: Path(os.environ.get("PARASIGHT_MODEL_PATH", BACKEND_DIR / "models" / "best.pt")))
    model_card_path: Path = field(default_factory=lambda: Path(os.environ.get("PARASIGHT_MODEL_CARD", BACKEND_DIR / "models" / "model_card.json")))
    parasites_path: Path = field(default_factory=lambda: Path(os.environ.get("PARASIGHT_PARASITES_JSON", REPO_DIR / "shared" / "parasites.json")))
    # "auto": YOLO if weights exist, otherwise the clearly-labelled demo detector.
    detector: str = field(default_factory=lambda: os.environ.get("PARASIGHT_DETECTOR", "auto"))
    conf_threshold: float | None = field(default_factory=lambda: float(os.environ["PARASIGHT_CONF_THRESHOLD"]) if os.environ.get("PARASIGHT_CONF_THRESHOLD") else None)
    min_report_conf: float = field(default_factory=lambda: float(os.environ.get("PARASIGHT_MIN_REPORT_CONF", "0.10")))
    iou_threshold: float = field(default_factory=lambda: float(os.environ.get("PARASIGHT_IOU", "0.45")))
    max_upload_mb: float = field(default_factory=lambda: float(os.environ.get("PARASIGHT_MAX_UPLOAD_MB", "10")))
    max_pixels: int = field(default_factory=lambda: int(os.environ.get("PARASIGHT_MAX_PIXELS", "40000000")))
    cors_origins: list[str] = field(default_factory=lambda: _env_list("PARASIGHT_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080"))
    reviewer_token: str | None = field(default_factory=lambda: os.environ.get("PARASIGHT_REVIEWER_TOKEN") or None)

    @property
    def database_url(self) -> str:
        return os.environ.get("PARASIGHT_DATABASE_URL", f"sqlite:///{self.data_dir / 'parasight.db'}")

    @property
    def upload_dir(self) -> Path:
        return self.data_dir / "uploads"

    @property
    def report_dir(self) -> Path:
        return self.data_dir / "reports"


def get_settings() -> Settings:
    return Settings()
