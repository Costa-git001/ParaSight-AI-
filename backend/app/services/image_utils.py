"""Image validation, ROI cropping and basic quality checks (FR-04, FR-05, image-quality guidance)."""
from __future__ import annotations

import io
from dataclasses import dataclass

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

ALLOWED_FORMATS = {"JPEG", "PNG", "BMP", "TIFF", "WEBP"}
MIN_SIDE = 32


class ImageValidationError(ValueError):
    """Raised for files that must be rejected; message is safe to show to the user."""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.status_code = status_code


@dataclass
class ROI:
    x: int
    y: int
    width: int
    height: int

    def as_dict(self) -> dict:
        return {"x": self.x, "y": self.y, "width": self.width, "height": self.height}


def load_and_validate(data: bytes, max_mb: float, max_pixels: int) -> Image.Image:
    """Decode bytes with Pillow (the declared content type is never trusted) and return an RGB image
    with EXIF orientation applied and all metadata dropped."""
    if not data:
        raise ImageValidationError("The file is empty.")
    if len(data) > max_mb * 1024 * 1024:
        raise ImageValidationError(f"Image is larger than the {max_mb:g} MB limit. Please resize or compress it.", 413)
    Image.MAX_IMAGE_PIXELS = max_pixels
    try:
        with Image.open(io.BytesIO(data)) as probe:
            fmt = probe.format
            probe.verify()
        img = Image.open(io.BytesIO(data))
        img.load()
    except Image.DecompressionBombError:
        raise ImageValidationError("Image resolution is too large.", 413) from None
    except (UnidentifiedImageError, OSError, SyntaxError):
        raise ImageValidationError("Unsupported or corrupted file. Upload a JPEG, PNG, BMP, TIFF or WebP image.", 415) from None
    if fmt not in ALLOWED_FORMATS:
        raise ImageValidationError(f"Unsupported image format '{fmt}'. Use JPEG, PNG, BMP, TIFF or WebP.", 415)
    img = ImageOps.exif_transpose(img).convert("RGB")
    if min(img.size) < MIN_SIDE:
        raise ImageValidationError(f"Image is too small (minimum {MIN_SIDE} px per side).")
    clean = Image.new("RGB", img.size)  # copy pixels only: strips EXIF/GPS and other metadata
    clean.paste(img)
    return clean


def parse_roi(img: Image.Image, x, y, w, h) -> ROI | None:
    vals = [x, y, w, h]
    if all(v is None for v in vals):
        return None
    if any(v is None for v in vals):
        raise ImageValidationError("ROI needs all of roi_x, roi_y, roi_width and roi_height.")
    x, y, w, h = (int(round(float(v))) for v in vals)
    W, H = img.size
    x, y = max(0, x), max(0, y)
    w, h = min(w, W - x), min(h, H - y)
    if w < MIN_SIDE or h < MIN_SIDE:
        raise ImageValidationError(f"Selected region is too small or outside the image (minimum {MIN_SIDE} px).")
    if (x, y, w, h) == (0, 0, W, H):
        return None
    return ROI(x, y, w, h)


def assess_quality(img: Image.Image) -> dict:
    """Cheap, explainable quality heuristics. Thresholds are guidance, not hard rejections."""
    g = np.asarray(ImageOps.grayscale(img).resize((512, max(1, int(512 * img.height / img.width)))), dtype=np.float32)
    lap = (-4 * g[1:-1, 1:-1] + g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:])
    blur = float(lap.var())
    brightness = float(g.mean())
    glare = float((g >= 250).mean())
    warnings = []
    if blur < 30:
        warnings.append("Image looks blurred - refocus the microscope before capturing.")
    if brightness < 50:
        warnings.append("Image is dark - increase illumination or open the condenser diaphragm.")
    elif brightness > 225:
        warnings.append("Image is over-exposed - reduce illumination.")
    if glare > 0.05:
        warnings.append("Strong glare detected - adjust lighting or phone position.")
    return {"blur_score": round(blur, 2), "brightness": round(brightness, 2),
            "glare_fraction": round(glare, 4), "warnings": warnings}
