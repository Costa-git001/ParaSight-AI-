import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from app.config import Settings
from app.main import create_app
from app.services.detector import DemoDetector, RawDetection


def make_field(ellipse=(250, 200, 360, 280), size=(640, 480), fmt="PNG") -> bytes:
    """Synthetic bright-field 'microscope' image with one oval cyst-like object."""
    img = Image.new("RGB", size, (214, 222, 190))
    d = ImageDraw.Draw(img)
    if ellipse:
        d.ellipse(ellipse, fill=(150, 130, 70), outline=(90, 80, 40), width=3)
    buf = io.BytesIO()
    img.save(buf, format=fmt)
    return buf.getvalue()


class FixedDetector:
    """Deterministic fake model used to test API logic independently of any ML library."""
    is_demo = False
    version = "test-fixed-1"
    name = "fixed"
    classes = ["cryptosporidium", "entamoeba_histolytica", "giardia"]
    input_size = 640
    threshold = 0.5

    def __init__(self, dets=None):
        self.dets = dets if dets is not None else [RawDetection("giardia", 0.91, 10, 10, 60, 50)]

    def detect(self, img):
        return [RawDetection(d.class_name, d.confidence, d.x1, d.y1, d.x2, d.y2) for d in self.dets]


@pytest.fixture
def settings(tmp_path, monkeypatch):
    monkeypatch.setenv("PARASIGHT_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("PARASIGHT_MAX_UPLOAD_MB", "1")
    return Settings()


def _client(settings, detector):
    app = create_app(settings, detector=detector)
    return TestClient(app)


@pytest.fixture
def client(settings):
    with _client(settings, FixedDetector()) as c:
        yield c


@pytest.fixture
def make_client(settings):
    clients = []

    def factory(detector):
        c = _client(settings, detector)
        c.__enter__()
        clients.append(c)
        return c
    yield factory
    for c in clients:
        c.__exit__(None, None, None)


@pytest.fixture
def demo_client(settings):
    with _client(settings, DemoDetector()) as c:
        yield c
