"""The one place that turns a reviewed leaf mask into the padded mask used for
training, so the probe and the training script can't drift apart.

A photo gets a padded mask only if its mask was ACCEPTED in review
(annotations/mask_review.csv). Rejected photos return None and are used as a
plain box crop instead.
"""
import csv
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent.parent
ANN = HERE / "annotations"
MASK_DIR = ANN / "leaf_masks"


@lru_cache(maxsize=1)
def _reviewed():
    verdicts = {r["photo"]: r["verdict"] for r in csv.DictReader(open(ANN / "mask_review.csv", encoding="utf-8"))}
    files = {r["photo"]: r["mask_file"] for r in csv.DictReader(open(ANN / "leaf_masks.csv", encoding="utf-8"))}
    return verdicts, files


def verdict(photo_key: str):
    return _reviewed()[0].get(photo_key)


def padded_mask_for(photo_key: str, box, size):
    """Bool array of `size` (width, height), True where the photo is kept; None if the
    mask was rejected or never reviewed."""
    from review_masks import clean_mask, padded_mask  # same definitions the reviewer saw
    verdicts, files = _reviewed()
    if verdicts.get(photo_key) != "accept":
        return None
    raw = clean_mask(np.asarray(Image.open(MASK_DIR / files[photo_key])) > 127)
    pad = padded_mask(raw, box)
    return cv2.resize(pad.astype(np.uint8), size, interpolation=cv2.INTER_NEAREST) > 0


def masked_leaf_input(im: Image.Image, mask, box, margin, size, fill, shift=(0.0, 0.0), flip=False, jitter=None,
                      resample=Image.BILINEAR, pre=None) -> np.ndarray:
    """Box crop (+ margin, optional shift), scaled into a `size` square on grey, with
    gray-world + CLAHE -- and, when `mask` is given, everything outside it grey.

    Fixed 2026-10-03: greying out BEFORE normalising tinted the grey surround differently
    in every photo (gray-world "corrected" the grey along with the leaf), which made the
    surround itself a per-photo clue. A second attempt took gray-world statistics from the
    leaf only, which forced every leaf's average colour to grey (and changed two things at
    once). Final: normalise the crop exactly as the box crop does, then reset everything
    outside the mask to exactly `fill`.
    """
    import preprocess_probe as pp
    W, H = im.size
    x0, y0, x1, y1 = box[0] * W, box[1] * H, box[2] * W, box[3] * H
    bw, bh = x1 - x0, y1 - y0
    dx, dy = shift[0] * bw, shift[1] * bh
    m = margin * max(bw, bh)
    rect = (round(max(0, x0 - m + dx)), round(max(0, y0 - m + dy)), round(min(W, x1 + m + dx)), round(min(H, y1 + m + dy)))
    c = im.crop(rect)
    k = Image.fromarray(mask.astype(np.uint8) * 255).crop(rect) if mask is not None else None
    s = size / max(c.size)
    new = (max(1, round(c.width * s)), max(1, round(c.height * s)))
    c = c.resize(new, resample)
    if k is not None:
        k = k.resize(new, Image.NEAREST)
    if flip:
        c = c.transpose(Image.FLIP_LEFT_RIGHT)
        k = k.transpose(Image.FLIP_LEFT_RIGHT) if k is not None else None
    if jitter is not None:
        c = jitter(c)
    out = np.empty((size, size, 3), np.float32)
    out[:] = fill
    ox, oy = (size - c.width) // 2, (size - c.height) // 2
    region = np.asarray(c, np.float32) / 255
    if pre is not None:  # e.g. glare.soften_glare (step 4), before the same normalisation
        region = pre(region)
    # Normalise exactly as the plain box crop does (so the leaf pixels are identical to
    # it), THEN grey out the surround -- the mask is the only thing that changes.
    region = pp.clahe(pp.gray_world(region))
    if k is not None:
        region[~(np.asarray(k) > 127)] = fill
    out[oy:oy + c.height, ox:ox + c.width] = region
    return out


def apply_mask(im: Image.Image, mask, fill) -> Image.Image:
    """Grey out everything outside the mask (fill = RGB in 0..1)."""
    if mask is None:
        return im
    a = np.asarray(im).copy()
    a[~mask] = (np.asarray(fill) * 255).astype(np.uint8)
    return Image.fromarray(a)
