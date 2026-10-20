"""Traces the leaf inside every hand-drawn box (annotations/leaf_boxes.csv)
with Segment Anything (ViT-B, models/sam_vit_b_01ec64.pth), as the input to a
"padded mask" preprocessing step: grow the outline outward by a fixed margin
and grey out everything beyond it.

Why padded: a mask that hugs the leaf exactly risks clipping the tip and the
wavy margins -- the two cues the paper names (Subroto, 2024). Growing it
outward first means an outline that is slightly off still keeps the whole edge.

Every photo is processed the same way, whatever its variety or phone, including
the vivo test photos (test photos need the same preprocessing; tracing an
outline is not training on them). Nothing here is accepted automatically: every
mask is reviewed by a person in scripts/review_masks.py before use.

Outputs:
  annotations/leaf_masks/<photo id>.png   raw SAM mask, 0/255, at the working size
  annotations/leaf_masks.csv              per photo: SAM score, mask area as a share
                                          of the box, share of the mask on the box edge,
                                          number of separate pieces, working size

Usage: python scripts/segment_leaves.py      (resumable: existing masks are skipped)
"""
import csv
import hashlib
import time
from pathlib import Path

import cv2
import numpy as np
import torch
from PIL import Image, ImageOps
import pillow_heif
from segment_anything import SamPredictor, sam_model_registry

pillow_heif.register_heif_opener()

HERE = Path(__file__).resolve().parent.parent
SOURCE_ROOT = Path(r"C:\Users\Admin\Downloads\Capstone Reference Thingy\Picture For Training")
ANN = HERE / "annotations"
MASK_DIR = ANN / "leaf_masks"
OUT_CSV = ANN / "leaf_masks.csv"
CHECKPOINT = HERE / "models" / "sam_vit_b_01ec64.pth"
SHORT_SIDE = 1024  # same working size as prepare_field_days.py
FIELDS = ["photo", "mask_file", "sam_score", "area_of_box", "edge_share", "pieces", "width", "height"]


def mask_id(photo: str) -> str:
    """Stable, filesystem-safe file name for a photo path."""
    return hashlib.md5(photo.encode("utf-8")).hexdigest()[:16]


def load(photo: str) -> np.ndarray:
    with Image.open(SOURCE_ROOT / photo) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        s = SHORT_SIDE / min(im.size)
        if s < 1:
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        return np.asarray(im)


def describe(mask: np.ndarray, box_px) -> dict:
    x0, y0, x1, y1 = box_px
    inside = mask[y0:y1, x0:x1]
    box_area = max(1, (x1 - x0) * (y1 - y0))
    border = np.zeros_like(inside, bool)
    border[[0, -1], :] = True
    border[:, [0, -1]] = True
    n, _, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    big = sum(1 for k in range(1, n) if stats[k, cv2.CC_STAT_AREA] >= 0.02 * box_area)
    return {
        "area_of_box": round(float(inside.sum()) / box_area, 4),
        "edge_share": round(float((inside & border).sum()) / max(1, border.sum()), 4),
        "pieces": big,
    }


def main():
    MASK_DIR.mkdir(parents=True, exist_ok=True)
    boxes = [b for b in csv.DictReader(open(ANN / "leaf_boxes.csv", encoding="utf-8")) if b["status"] == "ok"]
    done = {}
    if OUT_CSV.exists():
        done = {r["photo"]: r for r in csv.DictReader(open(OUT_CSV, encoding="utf-8"))}
    todo = [b for b in boxes if b["photo"] not in done]
    print(f"{len(boxes)} boxed photos; {len(done)} already traced; {len(todo)} to go")

    torch.set_num_threads(max(1, torch.get_num_threads()))
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"device: {device}")
    sam = sam_model_registry["vit_b"](checkpoint=str(CHECKPOINT)).eval().to(device)
    predictor = SamPredictor(sam)

    t0 = time.time()
    for k, b in enumerate(todo, 1):
        img = load(b["photo"])
        h, w = img.shape[:2]
        box_px = [round(float(b["x0"]) * w), round(float(b["y0"]) * h), round(float(b["x1"]) * w), round(float(b["y1"]) * h)]
        with torch.no_grad():
            predictor.set_image(img)
            masks, scores, _ = predictor.predict(box=np.array(box_px), multimask_output=True)
        best = int(np.argmax(scores))
        mask = masks[best]
        name = f"{mask_id(b['photo'])}.png"
        Image.fromarray((mask * 255).astype(np.uint8)).save(MASK_DIR / name)
        done[b["photo"]] = {"photo": b["photo"], "mask_file": name, "sam_score": round(float(scores[best]), 4),
                            **describe(mask, box_px), "width": w, "height": h}
        if k % 10 == 0 or k == len(todo):
            with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
                wr = csv.DictWriter(f, fieldnames=FIELDS)
                wr.writeheader()
                wr.writerows(done.values())
            rate = (time.time() - t0) / k
            print(f"  {k}/{len(todo)}  {rate:.1f}s per photo, ~{rate * (len(todo) - k) / 60:.0f} min left", flush=True)
    print("done")


if __name__ == "__main__":
    main()
