"""Parasite detectors.

* YoloDetector  - the real system: Ultralytics YOLOv8m weights trained with training/ (best.pt).
* DemoDetector  - a transparent, rule-based stand-in used ONLY when no trained weights are present,
                  so the full workflow (upload -> boxes -> 3D -> review -> report) can be demonstrated
                  and tested. It is NOT machine learning, its version string says so, its confidences
                  are capped below the review threshold, and the UI shows a red "demo model" banner.
"""
from __future__ import annotations

import json
import logging
from collections import deque
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import numpy as np
from PIL import Image, ImageOps

log = logging.getLogger("parasight.detector")

CANONICAL = ["cryptosporidium", "entamoeba_histolytica", "giardia"]


@dataclass
class RawDetection:
    class_name: str
    confidence: float
    x1: float
    y1: float
    x2: float
    y2: float


class Detector(Protocol):
    version: str
    name: str
    classes: list[str]
    threshold: float
    input_size: int
    is_demo: bool

    def detect(self, img: Image.Image) -> list[RawDetection]: ...


class YoloDetector:
    is_demo = False

    def __init__(self, weights: Path, card: dict, iou: float, min_conf: float, threshold: float | None):
        from ultralytics import YOLO  # heavy import, only when a real model is configured

        self.model = YOLO(str(weights))
        self.classes = [self.model.names[i] for i in sorted(self.model.names)]
        self.version = card.get("model_version", f"yolov8m-{weights.stem}")
        self.name = card.get("model_name", "YOLOv8m (Ultralytics) fine-tuned")
        self.input_size = int(card.get("input_size", 640))
        self.threshold = float(threshold if threshold is not None else card.get("threshold", 0.5))
        self.iou = iou
        self.min_conf = min_conf

    def detect(self, img: Image.Image) -> list[RawDetection]:
        res = self.model.predict(img, conf=self.min_conf, iou=self.iou, imgsz=self.input_size, verbose=False)[0]
        out = []
        for xyxy, conf, cls in zip(res.boxes.xyxy.tolist(), res.boxes.conf.tolist(), res.boxes.cls.tolist()):
            out.append(RawDetection(self.model.names[int(cls)], float(conf), *map(float, xyxy)))
        return out


class DemoDetector:
    """Classical image processing: background subtraction + Otsu threshold + connected components,
    then a size/shape rule assigns a class. Deterministic and explainable; deliberately low confidence."""

    is_demo = True
    version = "demo-heuristic-0 (NOT A TRAINED MODEL)"
    name = "Rule-based demo detector (placeholder until best.pt is installed)"
    classes = CANONICAL
    input_size = 256
    MAX_CONF = 0.45

    def __init__(self, threshold: float | None = None):
        self.threshold = threshold if threshold is not None else 0.5

    @staticmethod
    def _otsu(values: np.ndarray) -> float:
        hist, edges = np.histogram(values, bins=64)
        p = hist / max(hist.sum(), 1)
        omega = np.cumsum(p)
        mu = np.cumsum(p * edges[:-1])
        mu_t = mu[-1]
        sigma_b = (mu_t * omega - mu) ** 2 / np.maximum(omega * (1 - omega), 1e-9)
        return float(edges[int(np.nanargmax(sigma_b))])

    @staticmethod
    def _fill_holes(mask: np.ndarray) -> np.ndarray:
        """Binary hole filling: background not reachable from the border becomes foreground
        (turns a cyst outline with internal nuclei into a solid object)."""
        h, w = mask.shape
        outside = np.zeros_like(mask, dtype=bool)
        q = deque()
        for y in range(h):
            for x in (0, w - 1):
                if not mask[y, x] and not outside[y, x]:
                    outside[y, x] = True
                    q.append((y, x))
        for x in range(w):
            for y in (0, h - 1):
                if not mask[y, x] and not outside[y, x]:
                    outside[y, x] = True
                    q.append((y, x))
        while q:
            y, x = q.popleft()
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and not mask[ny, nx] and not outside[ny, nx]:
                    outside[ny, nx] = True
                    q.append((ny, nx))
        return ~outside

    @staticmethod
    def _components(mask: np.ndarray):
        h, w = mask.shape
        seen = np.zeros_like(mask, dtype=bool)
        ys, xs = np.nonzero(mask)
        for sy, sx in zip(ys.tolist(), xs.tolist()):
            if seen[sy, sx]:
                continue
            q = deque([(sy, sx)])
            seen[sy, sx] = True
            minx = maxx = sx
            miny = maxy = sy
            area = 0
            while q:
                y, x = q.popleft()
                area += 1
                minx, maxx, miny, maxy = min(minx, x), max(maxx, x), min(miny, y), max(maxy, y)
                for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        q.append((ny, nx))
            yield area, minx, miny, maxx, maxy

    def detect(self, img: Image.Image) -> list[RawDetection]:
        W, H = img.size
        scale = self.input_size / max(W, H)
        small = img.resize((max(1, int(W * scale)), max(1, int(H * scale))))
        g = np.asarray(ImageOps.grayscale(small), dtype=np.float32)
        diff = np.abs(g - np.median(g))
        thr = max(18.0, self._otsu(diff))
        mask = self._fill_holes(diff > thr)
        total = mask.size
        short_side = min(g.shape)
        candidates = []
        for area, x1, y1, x2, y2 in self._components(mask):
            if not 0.0008 * total <= area <= 0.25 * total:
                continue
            bw, bh = x2 - x1 + 1, y2 - y1 + 1
            aspect = max(bw, bh) / max(1, min(bw, bh))
            fill = area / (bw * bh)
            if aspect > 2.2 or fill < 0.5:
                continue  # debris-like: elongated or ragged
            # Ellipses fill pi/4 (~0.785) of their bounding box; irregular debris deviates from that.
            roundness = max(0.0, 1 - abs(fill - 0.785) / 0.3)
            candidates.append((roundness * area ** 0.5, area, x1, y1, x2, y2, aspect, fill, roundness))
        candidates.sort(reverse=True)
        out = []
        for _, area, x1, y1, x2, y2, aspect, fill, roundness in candidates[:3]:
            bw, bh = x2 - x1 + 1, y2 - y1 + 1
            rel = max(bw, bh) / short_side
            if aspect > 1.25:
                cls = "giardia"  # oval
            elif rel < 0.06:
                cls = "cryptosporidium"  # small and round
            else:
                cls = "entamoeba_histolytica"  # larger and round
            conf = round(min(self.MAX_CONF, 0.15 + 0.3 * roundness), 3)
            pad = 2
            out.append(RawDetection(cls, conf, max(0, (x1 - pad) / scale), max(0, (y1 - pad) / scale),
                                    min(W, (x2 + 1 + pad) / scale), min(H, (y2 + 1 + pad) / scale)))
        return out


def load_card(path: Path) -> dict:
    try:
        return json.loads(path.read_text())
    except (OSError, ValueError):
        return {}


def build_detector(kind: str, weights: Path, card_path: Path, iou: float, min_conf: float,
                   threshold: float | None) -> Detector:
    kind = kind.lower()
    if kind in ("yolo", "auto") and weights.exists():
        try:
            det = YoloDetector(weights, load_card(card_path), iou, min_conf, threshold)
            log.info("Loaded YOLO model %s (%s)", det.version, weights)
            return det
        except Exception:
            if kind == "yolo":
                raise
            log.exception("Could not load YOLO weights; falling back to demo detector")
    elif kind == "yolo":
        raise FileNotFoundError(f"PARASIGHT_DETECTOR=yolo but weights not found at {weights}")
    log.warning("Using DEMO detector - install trained weights at %s for real predictions", weights)
    return DemoDetector(threshold)
