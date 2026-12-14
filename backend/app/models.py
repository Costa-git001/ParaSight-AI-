"""ORM entities - follows the data design in proposal section 4.7 and Appendix B."""
from __future__ import annotations

import datetime as dt
import uuid

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


class ModelVersion(Base):
    __tablename__ = "model_versions"
    model_version: Mapped[str] = mapped_column(String(120), primary_key=True)
    model_name: Mapped[str] = mapped_column(String(200))
    supported_classes: Mapped[list] = mapped_column(JSON)
    input_size: Mapped[int] = mapped_column(Integer, default=640)
    threshold: Mapped[float] = mapped_column(Float)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    deployed_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_now)


class ImageRecord(Base):
    __tablename__ = "images"
    image_id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    uploader_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    source: Mapped[str] = mapped_column(String(20), default="upload")  # upload | camera | virtual_lab
    original_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    storage_uri: Mapped[str] = mapped_column(String(500))
    image_width: Mapped[int] = mapped_column(Integer)
    image_height: Mapped[int] = mapped_column(Integer)
    roi_coordinates: Mapped[dict | None] = mapped_column(JSON, nullable=True)  # pixels: x, y, width, height
    quality: Mapped[dict] = mapped_column(JSON, default=dict)
    uploaded_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_now)
    prediction: Mapped["Prediction"] = relationship(back_populates="image", uselist=False, cascade="all, delete-orphan")


class Prediction(Base):
    __tablename__ = "predictions"
    prediction_id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    image_id: Mapped[str] = mapped_column(ForeignKey("images.image_id", ondelete="CASCADE"))
    model_version: Mapped[str] = mapped_column(ForeignKey("model_versions.model_version"))
    parasite_present: Mapped[bool] = mapped_column(Boolean)
    predicted_class: Mapped[str] = mapped_column(String(60))
    confidence_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    class_scores: Mapped[dict] = mapped_column(JSON, default=dict)
    detections: Mapped[list] = mapped_column(JSON, default=list)
    low_confidence: Mapped[bool] = mapped_column(Boolean, default=False)
    processing_time_ms: Mapped[float] = mapped_column(Float)
    status: Mapped[str] = mapped_column(String(20), default="pending_review")  # pending_review|accepted|rejected
    message: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_now)
    image: Mapped[ImageRecord] = relationship(back_populates="prediction")
    model: Mapped[ModelVersion] = relationship()
    reviews: Mapped[list["Review"]] = relationship(back_populates="prediction", cascade="all, delete-orphan",
                                                   order_by="Review.reviewed_at")


class Review(Base):
    __tablename__ = "reviews"
    review_id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    prediction_id: Mapped[str] = mapped_column(ForeignKey("predictions.prediction_id", ondelete="CASCADE"))
    reviewer_name: Mapped[str] = mapped_column(String(120))
    decision: Mapped[str] = mapped_column(String(20))  # accepted | rejected
    corrected_class: Mapped[str | None] = mapped_column(String(60), nullable=True)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_now)
    prediction: Mapped[Prediction] = relationship(back_populates="reviews")


class Report(Base):
    __tablename__ = "reports"
    report_id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    prediction_id: Mapped[str] = mapped_column(ForeignKey("predictions.prediction_id", ondelete="CASCADE"))
    review_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    report_uri: Mapped[str] = mapped_column(String(500))
    generated_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_now)
