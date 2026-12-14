"""Annotated images and preliminary PDF reports (FR-13)."""
from __future__ import annotations

import datetime as dt
import html
import io
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Image as RLImage
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

COLOURS = {"cryptosporidium": (224, 82, 122), "entamoeba_histolytica": (232, 163, 61), "giardia": (63, 182, 139)}
DISCLAIMER = ("PRELIMINARY / EDUCATIONAL USE ONLY. This report was produced by an AI screening-support prototype. "
              "It is not a diagnosis and must not be used for treatment decisions. All findings require confirmation "
              "by a qualified laboratory professional.")


def annotate(image_path: Path, detections: list[dict], roi: dict | None) -> Image.Image:
    img = Image.open(image_path).convert("RGB")
    draw = ImageDraw.Draw(img)
    lw = max(2, int(min(img.size) / 250))
    try:
        font = ImageFont.load_default(size=max(12, int(min(img.size) / 35)))
    except TypeError:  # Pillow < 10.1
        font = ImageFont.load_default()
    if roi:
        draw.rectangle([roi["x"], roi["y"], roi["x"] + roi["width"], roi["y"] + roi["height"]], outline=(80, 140, 255), width=lw)
    for d in detections:
        col = COLOURS.get(d["class_name"], (255, 255, 0))
        x1, y1, x2, y2 = d["bbox"]
        draw.rectangle([x1, y1, x2, y2], outline=col, width=lw if d["above_threshold"] else max(1, lw // 2))
        label = f"{d['class_name']} {d['confidence']:.2f}"
        tb = draw.textbbox((x1, y1), label, font=font)
        ty = y1 - (tb[3] - tb[1]) - 4 if y1 > (tb[3] - tb[1]) + 4 else y2 + 2
        draw.rectangle([x1, ty, x1 + tb[2] - tb[0] + 6, ty + tb[3] - tb[1] + 4], fill=col)
        draw.text((x1 + 3, ty + 1), label, fill=(0, 0, 0), font=font)
    return img


def build_pdf(pred, image, model, reviews, annotated: Image.Image, out_path: Path) -> Path:
    styles = getSampleStyleSheet()
    story = [Paragraph("ParaSight AI - Preliminary Screening Report", styles["Title"]),
             Paragraph(f"<font color='#b00020'><b>{DISCLAIMER}</b></font>", styles["Normal"]), Spacer(1, 6 * mm)]

    def fmt(t):
        return t.strftime("%Y-%m-%d %H:%M UTC") if t else "-"

    rows = [
        ["Prediction ID", pred.prediction_id], ["Image ID", image.image_id],
        ["Original file", Paragraph(html.escape(image.original_filename or "-"), styles["Normal"])], ["Uploaded", fmt(image.uploaded_at)],
        ["Image size", f"{image.image_width} x {image.image_height} px"],
        ["Region of interest", str(image.roi_coordinates) if image.roi_coordinates else "Full image"],
        ["Model version", model.model_version + (" (DEMO)" if model.is_demo else "")],
        ["Confidence threshold", f"{model.threshold:.2f}"],
        ["Parasite present (AI)", "Yes" if pred.parasite_present else "No"],
        ["Predicted class", pred.predicted_class],
        ["Confidence score", f"{pred.confidence_score:.2f}" if pred.confidence_score is not None else "-"],
        ["Low confidence", "YES - manual review required" if pred.low_confidence else "No"],
        ["Processing time", f"{pred.processing_time_ms:.0f} ms"],
        ["Review status", pred.status.replace("_", " ")],
    ]
    t = Table(rows, colWidths=[45 * mm, 120 * mm])
    t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.4, colors.grey), ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#e8f4f4")),
                           ("FONTSIZE", (0, 0), (-1, -1), 9)]))
    story += [t, Spacer(1, 5 * mm)]

    buf = io.BytesIO()
    annotated.thumbnail((1200, 1200))
    annotated.save(buf, format="PNG")
    buf.seek(0)
    w = 165 * mm
    h = w * annotated.height / annotated.width
    if h > 110 * mm:
        h = 110 * mm
        w = h * annotated.width / annotated.height
    story += [RLImage(buf, width=w, height=h), Spacer(1, 4 * mm)]

    if pred.detections:
        drows = [["#", "Class", "Confidence", "Box (x1, y1, x2, y2) px", "Above threshold"]]
        for i, d in enumerate(pred.detections, 1):
            drows.append([str(i), d["class_name"], f"{d['confidence']:.2f}", ", ".join(f"{v:.0f}" for v in d["bbox"]),
                          "yes" if d["above_threshold"] else "no"])
        dt_ = Table(drows)
        dt_.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.4, colors.grey), ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0b5d6b")),
                                 ("TEXTCOLOR", (0, 0), (-1, 0), colors.white), ("FONTSIZE", (0, 0), (-1, -1), 8)]))
        story += [Paragraph("Detections", styles["Heading3"]), dt_]
    else:
        story.append(Paragraph("No parasite structures were detected by the model.", styles["Normal"]))

    if image.quality.get("warnings"):
        story += [Paragraph("Image-quality warnings", styles["Heading3"])] + [Paragraph("- " + w_, styles["Normal"]) for w_ in image.quality["warnings"]]

    story.append(Paragraph("Human review", styles["Heading3"]))
    if reviews:
        for r in reviews:
            txt = f"{fmt(r.reviewed_at)} - <b>{r.decision.upper()}</b> by {html.escape(r.reviewer_name)}"
            if r.corrected_class:
                txt += f"; corrected class: {html.escape(r.corrected_class)}"
            if r.comment:
                txt += f"<br/>Comment: {html.escape(r.comment)}"
            story.append(Paragraph(txt, styles["Normal"]))
    else:
        story.append(Paragraph("Not yet reviewed. This result is an unconfirmed AI suggestion.", styles["Normal"]))
    story += [Spacer(1, 6 * mm), Paragraph(f"Generated {dt.datetime.now(dt.timezone.utc):%Y-%m-%d %H:%M UTC} by ParaSight AI.", styles["Italic"])]

    out_path.parent.mkdir(parents=True, exist_ok=True)
    SimpleDocTemplate(str(out_path), pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=15 * mm,
                      bottomMargin=15 * mm, title="ParaSight AI preliminary report").build(story)
    return out_path
