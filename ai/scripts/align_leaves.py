"""Step 3: leaf alignment -- rotate each box crop so the leaf points tip-up.

Direction comes from the leaf's traced outline (annotations/leaf_masks/, cleaned
with review_masks.clean_mask): the long axis is the outline's principal axis,
and the TIP is the end with less leaf area in its outer 30% (coffee leaves taper
to a long pointed tip; the base end is broader). Every outline is used for
direction, including masks rejected in review -- a bulge onto a neighbouring
leaf barely moves the long axis. Whether the tip guess is right is checked by a
person (scripts/check_alignment.py, gate: >= 95% correct) before any use.

Only the rotation changes compared with the current best input (box crop +
gray-world + CLAHE): the hand-drawn box is rotated with the photo and its new
bounding box is cropped with the same margin. Where the rotated crop reaches
past the photo's edge, those pixels are excluded from the colour statistics and
set to the neutral grey afterwards (the tinted-surround lesson from leaf_mask.py).

Usage: python scripts/align_leaves.py   (writes annotations/leaf_orientation.csv and
       experiments/alignment/sample.jpg for a first visual check)
"""
import csv
import math
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent.parent
ANN = HERE / "annotations"
OUT_CSV = ANN / "leaf_orientation.csv"
END_FRAC = 0.30


def orientation(mask: np.ndarray):
    """(rotation in degrees, counter-clockwise, that turns the tip up; tip/base area ratio)."""
    ys, xs = np.nonzero(mask)
    pts = np.stack([xs, ys], 1).astype(np.float64)
    c = pts.mean(0)
    evals, evecs = np.linalg.eigh(np.cov((pts - c).T))
    v = evecs[:, np.argmax(evals)]                      # long axis, image coords (y down)
    t = (pts - c) @ v
    lo, hi = t.min(), t.max()
    span = hi - lo
    area_hi = (t > hi - END_FRAC * span).sum()
    area_lo = (t < lo + END_FRAC * span).sum()
    d = v if area_hi < area_lo else -v                  # unit vector centre -> tip
    alpha = math.degrees(math.atan2(-d[1], d[0]))       # tip direction, maths convention (y up)
    ratio = min(area_hi, area_lo) / max(area_hi, area_lo)
    return (90.0 - alpha + 180.0) % 360.0 - 180.0, float(ratio)


def rotate_point(x, y, cx, cy, angle):
    """Where PIL's Image.rotate(angle, center=(cx, cy)) moves (x, y)."""
    a = math.radians(angle)
    dx, dy = x - cx, y - cy
    return cx + dx * math.cos(a) + dy * math.sin(a), cy - dx * math.sin(a) + dy * math.cos(a)


def aligned_input(im: Image.Image, box, angle, margin, size, fill, shift=(0.0, 0.0), flip=False, jitter=None,
                  resample=Image.BILINEAR) -> np.ndarray:
    import preprocess_probe as pp
    W, H = im.size
    x0, y0, x1, y1 = box[0] * W, box[1] * H, box[2] * W, box[3] * H
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    rot = im.rotate(angle, resample=Image.BILINEAR, center=(cx, cy))
    valid = Image.new("L", im.size, 255).rotate(angle, resample=Image.NEAREST, center=(cx, cy))
    corners = [rotate_point(x, y, cx, cy, angle) for x, y in ((x0, y0), (x1, y0), (x0, y1), (x1, y1))]
    rx0, rx1 = min(p[0] for p in corners), max(p[0] for p in corners)
    ry0, ry1 = min(p[1] for p in corners), max(p[1] for p in corners)
    bw, bh = rx1 - rx0, ry1 - ry0
    dx, dy = shift[0] * bw, shift[1] * bh
    m = margin * max(bw, bh)
    rect = (round(max(0, rx0 - m + dx)), round(max(0, ry0 - m + dy)), round(min(W, rx1 + m + dx)), round(min(H, ry1 + m + dy)))
    c, k = rot.crop(rect), valid.crop(rect)
    s = size / max(c.size)
    new = (max(1, round(c.width * s)), max(1, round(c.height * s)))
    c, k = c.resize(new, resample), k.resize(new, Image.NEAREST)
    if flip:
        c, k = c.transpose(Image.FLIP_LEFT_RIGHT), k.transpose(Image.FLIP_LEFT_RIGHT)
    if jitter is not None:
        c = jitter(c)
    region = np.asarray(c, np.float32) / 255
    ok = np.asarray(k) > 127
    if ok.all():
        region = pp.clahe(pp.gray_world(region))        # identical to the box crop
    else:
        means = region[ok].mean(0)
        region = pp.clahe(np.clip(region * (means.mean() / (means + 1e-6)), 0, 1))
        region[~ok] = fill
    out = np.empty((size, size, 3), np.float32)
    out[:] = fill
    ox, oy = (size - c.width) // 2, (size - c.height) // 2
    out[oy:oy + c.height, ox:ox + c.width] = region
    return out


def main():
    from review_masks import clean_mask
    from segment_leaves import MASK_DIR, SOURCE_ROOT, load
    masks = list(csv.DictReader(open(ANN / "leaf_masks.csv", encoding="utf-8")))
    rows = []
    for m in masks:
        mask = clean_mask(np.asarray(Image.open(MASK_DIR / m["mask_file"])) > 127)
        angle, ratio = orientation(mask)
        rows.append({"photo": m["photo"], "rotate_deg": round(angle, 2), "tip_base_area_ratio": round(ratio, 3)})
    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    a = np.array([abs(r["rotate_deg"]) for r in rows])
    rt = np.array([r["tip_base_area_ratio"] for r in rows])
    print(f"{len(rows)} leaves: rotation |deg| median {np.median(a):.0f}, share rotated > 90 deg (tip was pointing down) "
          f"{(a > 90).mean():.0%}; tip/base area ratio median {np.median(rt):.2f} (near 1 = ambiguous: {(rt > 0.9).mean():.0%})")


if __name__ == "__main__":
    main()
