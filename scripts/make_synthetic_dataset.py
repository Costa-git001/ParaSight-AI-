"""Create a tiny SYNTHETIC YOLO dataset (drawn ellipses) to smoke-test the training pipeline on CPU.

The resulting model is meaningless for real microscopy - use it only to check that prepare_dataset.py,
train.py, evaluate.py and the backend's YOLO loading work on your machine before spending GPU time.

    python scripts/make_synthetic_dataset.py --out /tmp/smoke/raw
    python training/prepare_dataset.py --sources /tmp/smoke/raw --out /tmp/smoke/ds
    python training/train.py --data /tmp/smoke/ds/data.yaml --model yolov8n.pt --epochs 3 --imgsz 320 --batch 8 --device cpu
"""
import argparse
import os
import random

from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("--out", default="/tmp/smoke/raw")
args = ap.parse_args()
random.seed(0)
names = ["ParasiteAI", "cryptosporidium", "entamoeba_histolytica", "giardia"]  # mimics the Roboflow export order
os.makedirs(args.out, exist_ok=True)
with open(f"{args.out}/data.yaml", "w") as f:
    f.write(f"names: {names}\nnc: 4\n")
for split, n in [("train", 60), ("valid", 15), ("test", 15)]:
    os.makedirs(f"{args.out}/{split}/images", exist_ok=True)
    os.makedirs(f"{args.out}/{split}/labels", exist_ok=True)
    for i in range(n):
        im = Image.new("RGB", (320, 320), (214, 222, 190))
        d = ImageDraw.Draw(im)
        lines = []
        for _ in range(random.randint(1, 3)):
            c = random.choice([1, 2, 3])
            x, y = random.randint(50, 270), random.randint(50, 270)
            rx, ry = {1: (8, 8), 2: (26, 26), 3: (18, 28)}[c]
            d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=(150, 130, 70), outline=(80, 60, 30), width=2)
            lines.append(f"{c} {x/320:.4f} {y/320:.4f} {2*rx/320:.4f} {2*ry/320:.4f}")
        stem = f"s{split}{i}_jpg.rf.{random.getrandbits(32):08x}"
        im.save(f"{args.out}/{split}/images/{stem}.jpg")
        with open(f"{args.out}/{split}/labels/{stem}.txt", "w") as f:
            f.write("\n".join(lines))
print("synthetic dataset written to", args.out)
