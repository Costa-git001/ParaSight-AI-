from PIL import Image

from app.services.analysis import summarise
from app.services.detector import RawDetection
from app.services.image_utils import ImageValidationError, assess_quality, parse_roi
import pytest

CLASSES = ["cryptosporidium", "entamoeba_histolytica", "giardia"]


def test_summarise_picks_top_and_class_scores():
    r = summarise([RawDetection("giardia", 0.6, 0, 0, 10, 10), RawDetection("cryptosporidium", 0.9, 0, 0, 5, 5),
                   RawDetection("giardia", 0.8, 0, 0, 10, 10)], CLASSES, 0.5, 100, 100)
    assert r.predicted_class == "cryptosporidium"
    assert r.class_scores == {"cryptosporidium": 0.9, "entamoeba_histolytica": 0.0, "giardia": 0.8}
    assert [d["confidence"] for d in r.detections] == [0.9, 0.8, 0.6]


def test_roi_clamped_and_full_image_ignored():
    img = Image.new("RGB", (200, 100))
    assert parse_roi(img, 0, 0, 200, 100) is None
    roi = parse_roi(img, 150, 10, 500, 80)
    assert (roi.x, roi.width, roi.height) == (150, 50, 80)
    with pytest.raises(ImageValidationError):
        parse_roi(img, 190, 0, 50, 50)


def test_quality_flags_dark_flat_image():
    q = assess_quality(Image.new("RGB", (300, 300), (10, 10, 10)))
    assert any("dark" in w for w in q["warnings"])
    assert any("blurred" in w for w in q["warnings"])
