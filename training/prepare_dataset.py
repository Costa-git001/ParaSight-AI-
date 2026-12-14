"""Merge, clean and split YOLO-format parasite datasets into the canonical ParaSight AI layout.

What it does (mirrors section 3.5 "Data Preparation" of the project proposal):
  1. Reads one or more YOLO datasets (each with a data.yaml listing class names).
  2. Maps every source class name onto the 3 canonical classes via ALIASES; unknown classes
     (e.g. the stray "ParasiteAI" label in the Roboflow export) are dropped and logged.
  3. Removes exact duplicate images (SHA-1 of file bytes) and unreadable files.
  4. Groups Roboflow augmentations of the same original image ("<stem>_jpg.rf.<hash>") so that
     variants of one source image never land in different splits (prevents train/test leakage).
  5. Creates a fixed, seeded, class-stratified 70/15/15 train/val/test split.
  6. Writes data.yaml, dataset_register.csv (provenance of every image) and class_counts.json.

Usage
    python prepare_dataset.py --sources ../datasets/raw/parasiteai [more dirs...] --out ../datasets/parasight
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import random
import re
import shutil
from collections import Counter, defaultdict
from pathlib import Path

import yaml
from PIL import Image

CANONICAL = ["cryptosporidium", "entamoeba_histolytica", "giardia"]

# Lower-cased source label -> canonical label. Extend this when adding a new source.
ALIASES = {
    "cryptosporidium": "cryptosporidium",
    "cryptosporidium spp": "cryptosporidium",
    "crypto": "cryptosporidium",
    "cryptosporidium_cyst": "cryptosporidium",
    "entamoeba_histolytica": "entamoeba_histolytica",
    "entamoeba histolytica": "entamoeba_histolytica",
    "entamoeba": "entamoeba_histolytica",
    "entamoeba complex": "entamoeba_histolytica",  # ParasitoBank: E. histolytica/dispar/moshkovskii complex
    "giardia": "giardia",
    "giardia lamblia": "giardia",
    "giardia duodenalis": "giardia",
    "giardia_cyst": "giardia",
}

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff"}
RF_GROUP = re.compile(r"^(?P<stem>.+?)_(jpg|jpeg|png|bmp)\.rf\.[0-9a-f]+$", re.IGNORECASE)


def load_names(src: Path) -> list[str]:
    yml = next((p for p in [src / "data.yaml", src / "data.yml"] if p.exists()), None)
    if yml is None:
        raise SystemExit(f"{src}: no data.yaml found")
    names = yaml.safe_load(yml.read_text())["names"]
    if isinstance(names, dict):
        names = [names[k] for k in sorted(names)]
    return [str(n) for n in names]


def find_pairs(src: Path):
    """Yield (image_path, label_path_or_None) for every image under src."""
    for img in sorted(src.rglob("*")):
        if img.suffix.lower() not in IMAGE_EXTS or "images" not in img.parts:
            continue
        rel = list(img.parts)
        idx = len(rel) - 1 - rel[::-1].index("images")
        rel[idx] = "labels"
        label = Path(*rel).with_suffix(".txt")
        yield img, (label if label.exists() else None)


def group_key(img: Path, source_name: str) -> str:
    m = RF_GROUP.match(img.stem)
    return f"{source_name}:{m.group('stem') if m else img.stem}"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sources", nargs="+", required=True)
    ap.add_argument("--out", default="../datasets/parasight")
    ap.add_argument("--split", nargs=3, type=float, default=[0.70, 0.15, 0.15])
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--drop-empty", action="store_true", help="drop images with no remaining labels")
    args = ap.parse_args()

    out = Path(args.out)
    if out.exists():
        shutil.rmtree(out)
    seen_hashes: set[str] = set()
    groups: dict[str, list[dict]] = defaultdict(list)
    dropped = Counter()

    for s in args.sources:
        src = Path(s)
        names = load_names(src)
        for img, label in find_pairs(src):
            data = img.read_bytes()
            digest = hashlib.sha1(data).hexdigest()
            if digest in seen_hashes:
                dropped["duplicate"] += 1
                continue
            try:
                with Image.open(img) as im:
                    im.verify()
            except Exception:
                dropped["unreadable"] += 1
                continue
            seen_hashes.add(digest)
            lines, classes = [], []
            if label:
                for row in label.read_text().splitlines():
                    parts = row.split()
                    if len(parts) < 5:
                        continue
                    src_name = names[int(parts[0])].strip().lower()
                    canon = ALIASES.get(src_name)
                    if canon is None:
                        dropped[f"class:{src_name}"] += 1
                        continue
                    cid = CANONICAL.index(canon)
                    lines.append(" ".join([str(cid), *parts[1:5]]))
                    classes.append(canon)
            if not lines and args.drop_empty:
                dropped["empty"] += 1
                continue
            groups[group_key(img, src.name)].append(
                {"img": img, "lines": lines, "classes": classes, "sha1": digest, "source": src.name})

    # Stratify groups by their dominant class (or "background").
    by_strat: dict[str, list[str]] = defaultdict(list)
    for key, items in groups.items():
        c = Counter(cl for it in items for cl in it["classes"])
        by_strat[c.most_common(1)[0][0] if c else "background"].append(key)

    rng = random.Random(args.seed)
    assignment: dict[str, str] = {}
    for strat, keys in sorted(by_strat.items()):
        keys.sort()
        rng.shuffle(keys)
        n = len(keys)
        n_train = round(n * args.split[0])
        n_val = round(n * args.split[1])
        for i, k in enumerate(keys):
            assignment[k] = "train" if i < n_train else "val" if i < n_train + n_val else "test"

    counts = {sp: Counter() for sp in ("train", "val", "test")}
    images_per_split = Counter()
    register_rows = []
    for key, items in groups.items():
        split = assignment[key]
        for it in items:
            name = f"{it['source']}__{it['img'].stem}{it['img'].suffix.lower()}"
            (out / "images" / split).mkdir(parents=True, exist_ok=True)
            (out / "labels" / split).mkdir(parents=True, exist_ok=True)
            shutil.copy2(it["img"], out / "images" / split / name)
            (out / "labels" / split / Path(name).with_suffix(".txt")).write_text("\n".join(it["lines"]))
            counts[split].update(it["classes"])
            images_per_split[split] += 1
            register_rows.append([name, it["source"], str(it["img"]), it["sha1"], split, len(it["lines"]),
                                  ";".join(sorted(set(it["classes"])))])

    (out / "data.yaml").write_text(yaml.safe_dump(
        {"path": str(out.resolve()), "train": "images/train", "val": "images/val", "test": "images/test",
         "names": {i: n for i, n in enumerate(CANONICAL)}}, sort_keys=False))
    with open(out / "dataset_register.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["file", "source", "original_path", "sha1", "split", "n_boxes", "classes"])
        w.writerows(register_rows)
    summary = {"images_per_split": dict(images_per_split),
               "boxes_per_class": {sp: dict(c) for sp, c in counts.items()},
               "dropped": dict(dropped), "seed": args.seed, "split": args.split}
    (out / "class_counts.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
