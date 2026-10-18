"""Objective photo-quality measurements for every on-site training photo, used
to screen out photos that are too blurred or badly exposed to preprocess.

Every photo is measured the same way, whatever its variety or phone, at the
same working size the training data uses (shorter side 1024 px, EXIF rotation
applied), on its central 60% (where the leaf is in almost every photo):
  sharpness   variance of the Laplacian (edge strength); low = blurred
  blown       share of pixels at >= 250 brightness in any channel (glare / overexposure)
  dark        share of pixels at <= 10 brightness in every channel (crushed shadow)
  brightness  mean brightness 0..255

Thresholds are chosen afterwards from contact sheets that show the photos
WITHOUT their variety or phone, and only then is the removal rate checked per
variety and per session -- so the filter can't quietly favour one class.

Usage: python scripts/photo_quality.py   (writes annotations/photo_quality.csv
       and experiments/photo_quality/ contact sheets)
"""
import csv
import re
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageOps
import pillow_heif

pillow_heif.register_heif_opener()

HERE = Path(__file__).resolve().parent.parent
SOURCE_ROOT = Path(r"C:\Users\Admin\Downloads\Capstone Reference Thingy\Picture For Training")
OUT_CSV = HERE / "annotations" / "photo_quality.csv"
SHEETS = HERE / "experiments" / "photo_quality"
DAY_DIR = re.compile(r"^day\s*(\d+)", re.IGNORECASE)
SHORT_SIDE = 1024


def photos():
    out = []
    for cls in ("Arabica", "Robusta"):
        for d in sorted((SOURCE_ROOT / cls).iterdir()):
            if d.is_dir() and DAY_DIR.match(d.name):
                out += [p for p in sorted(d.iterdir()) if p.is_file()]
    return out


def load(p):
    with Image.open(p) as im:
        exif = im.getexif()
        camera = f"{exif.get(271, '')} {exif.get(272, '')}".strip()
        taken = (exif.get_ifd(0x8769).get(36867) or exif.get(306) or "")[:10].replace(":", "-")
        if im.format == "JPEG":
            im.draft("RGB", (SHORT_SIDE * 2, SHORT_SIDE * 2))
        im = ImageOps.exif_transpose(im).convert("RGB")
        s = SHORT_SIDE / min(im.size)
        if s < 1:
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        return np.asarray(im), camera, taken


def measure(a):
    h, w = a.shape[:2]
    c = a[int(h * .2):int(h * .8), int(w * .2):int(w * .8)]
    gray = cv2.cvtColor(c, cv2.COLOR_RGB2GRAY)
    return {
        "sharpness": round(float(cv2.Laplacian(gray, cv2.CV_64F).var()), 1),
        "blown": round(float((c >= 250).any(-1).mean()), 4),
        "dark": round(float((c <= 10).all(-1).mean()), 4),
        "brightness": round(float(gray.mean()), 1),
    }


def sheet(rows, thumbs, key, title, path, n=40, reverse=False):
    """The n most extreme photos for one measure, labelled only with rank + value."""
    order = sorted(range(len(rows)), key=lambda i: rows[i][key], reverse=reverse)[:n]
    tw, th, cols = 200, 260, 10
    img = Image.new("RGB", (cols * tw, ((n + cols - 1) // cols) * th + 30), "white")
    d = ImageDraw.Draw(img)
    d.text((6, 8), title, fill="black")
    for k, i in enumerate(order):
        x, y = (k % cols) * tw, 30 + (k // cols) * th
        img.paste(thumbs[i], (x + 2, y))
        d.text((x + 4, y + 242), f"#{k + 1}  {key}={rows[i][key]}", fill="black")
    img.save(path, quality=85)


def main():
    SHEETS.mkdir(parents=True, exist_ok=True)
    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    rows, thumbs = [], []
    for p in photos():
        a, camera, taken = load(p)
        rows.append({"photo": p.relative_to(SOURCE_ROOT).as_posix(), "camera": camera, "taken": taken, **measure(a)})
        t = Image.fromarray(a)
        t.thumbnail((196, 238))
        thumbs.append(t)
    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    sheet(rows, thumbs, "sharpness", "Least sharp first (variance of Laplacian, centre 60%)", SHEETS / "least_sharp.jpg")
    sheet(rows, thumbs, "blown", "Most blown-out highlights first", SHEETS / "most_blown.jpg", reverse=True)
    sheet(rows, thumbs, "dark", "Most crushed shadow first", SHEETS / "most_dark.jpg", reverse=True)
    for k in ("sharpness", "blown", "dark", "brightness"):
        v = np.array([r[k] for r in rows])
        print(f"{k:<11} min {v.min():<8} p5 {np.percentile(v, 5):<8.4g} median {np.median(v):<8.4g} p95 {np.percentile(v, 95):<8.4g} max {v.max()}")
    print(f"{len(rows)} photos -> {OUT_CSV}")


if __name__ == "__main__":
    main()
