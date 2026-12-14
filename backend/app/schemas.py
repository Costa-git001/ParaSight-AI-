"""Pydantic request/response schemas (the API contract in docs/API.md)."""
from __future__ import annotations

import datetime as dt
from typing import Literal

from pydantic import BaseModel, Field


class DetectionOut(BaseModel):
    class_name: str = Field(examples=["giardia"])
    confidence: float = Field(ge=0, le=1)
    bbox: list[float] = Field(description="[x1, y1, x2, y2] in ORIGINAL image pixels")
    bbox_norm: list[float] = Field(description="[x1, y1, x2, y2] normalised 0-1 to the original image")
    above_threshold: bool


class ReviewIn(BaseModel):
    reviewer_name: str = Field(min_length=1, max_length=120)
    decision: Literal["accepted", "rejected"]
    corrected_class: str | None = Field(default=None, max_length=60)
    comment: str | None = Field(default=None, max_length=2000)


class ReviewOut(ReviewIn):
    review_id: str
    reviewed_at: dt.datetime


class ModelInfo(BaseModel):
    model_version: str
    model_name: str
    supported_classes: list[str]
    input_size: int
    threshold: float
    is_demo: bool


class QualityOut(BaseModel):
    blur_score: float
    brightness: float
    glare_fraction: float
    warnings: list[str]


class PredictionOut(BaseModel):
    prediction_id: str
    image_id: str
    status: str
    parasite_present: bool
    predicted_class: str
    confidence_score: float | None
    class_scores: dict[str, float]
    detections: list[DetectionOut]
    low_confidence: bool
    message: str
    model_version: str
    is_demo_model: bool
    threshold: float
    processing_time_ms: float
    image_width: int
    image_height: int
    roi: dict | None
    quality: QualityOut
    original_filename: str | None
    uploader_name: str | None
    source: str
    created_at: dt.datetime
    image_url: str
    annotated_image_url: str
    report_url: str
    reviews: list[ReviewOut]


class PredictionList(BaseModel):
    items: list[PredictionOut]
    total: int


class Health(BaseModel):
    status: Literal["ok"]
    model_loaded: bool
    model_version: str
    is_demo_model: bool
    detector: str


class Stats(BaseModel):
    total: int
    pending_review: int
    accepted: int
    rejected: int
    parasite_present: int
    by_class: dict[str, int]
    mean_processing_time_ms: float | None
