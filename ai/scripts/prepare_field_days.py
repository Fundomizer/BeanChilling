"""Builds data_field_days/day<N>/{arabica,robusta}/ from the per-day on-site
photo folders (Picture For Training/{Arabica,Robusta}/day <N>_<date>/).

Same idea as prepare_field_data.py -- decode every photo, whatever its source
format, and re-encode it through one identical Pillow JPEG pipeline so the file
format can't act as a shortcut -- with three additions, because from Day 2 the
photos come from different phones:
  * EXIF orientation is applied (exif_transpose). Pillow does not do this for
    JPEG on its own, while HEIC decoding does, so without it a JPG-vs-HEIC split
    would survive as "sideways vs upright".
  * Every image is downscaled to the same shorter side (SHORT_SIDE), so phones
    with very different sensor resolutions (3 MP..48 MP) don't leave a
    sharpness/noise-scale cue behind. Never upscaled.
  * A manifest.csv records each photo's day, class, source camera model, source
    format and original size (EXIF itself is stripped from the output), so a
    later evaluation can hold out by day or by phone.

This removes *file-level* cues only. It cannot remove a real difference between
phones (colour rendering, lens, processing) -- check for that separately, e.g.
with scripts/diagnose_domain_gap.py-style colour features per phone.

Exact duplicates are dropped by hash, across all days, within a class; a hash
shared between the two classes is reported and skipped from both.

Usage: python scripts/prepare_field_days.py [source_root] [out_dir_name]
"""
import csv
import hashlib
import re
import sys
from collections import defaultdict
from pathlib import Path

from PIL import Image, ImageOps
import pillow_heif

pillow_heif.register_heif_opener()

HERE = Path(__file__).resolve().parent.parent
SOURCE_ROOT = Path(
    sys.argv[1] if len(sys.argv) > 1
    else r"C:\Users\Admin\Downloads\Capstone Reference Thingy\Picture For Training"
)
OUT_DIR = HERE / (sys.argv[2] if len(sys.argv) > 2 else "data_field_days")

JPEG_QUALITY = 95
SHORT_SIDE = 1024
CLASSES = ("arabica", "robusta")
DAY_DIR = re.compile(r"^day\s*(\d+)", re.IGNORECASE)


def find_photos():
    """(class_name, day_number, path) for every photo under SOURCE_ROOT."""
    found = []
    for class_name in CLASSES:
        class_root = SOURCE_ROOT / class_name.capitalize()
        for day_dir in sorted(class_root.iterdir()):
            match = DAY_DIR.match(day_dir.name)
            if not (day_dir.is_dir() and match):
                continue
            for path in sorted(day_dir.iterdir()):
                if path.is_file():
                    found.append((class_name, int(match.group(1)), path))
    return found


def camera_model(img: Image.Image) -> str:
    exif = img.getexif()
    return f"{exif.get(271, '')} {exif.get(272, '')}".strip()


def convert(src: Path, out_path: Path):
    """Decode, orient, downscale and re-encode one photo; return its metadata."""
    with Image.open(src) as img:
        camera = camera_model(img)
        original_size = img.size
        img = ImageOps.exif_transpose(img).convert("RGB")
        short = min(img.size)
        if short > SHORT_SIDE:
            scale = SHORT_SIDE / short
            img = img.resize(
                (round(img.width * scale), round(img.height * scale)), Image.LANCZOS
            )
        out_path.parent.mkdir(parents=True, exist_ok=True)
        img.save(out_path, "JPEG", quality=JPEG_QUALITY)
    return camera, original_size


def main():
    photos = find_photos()
    hashes = {p: hashlib.md5(p.read_bytes()).hexdigest() for _, _, p in photos}

    classes_by_hash = defaultdict(set)
    for class_name, _, path in photos:
        classes_by_hash[hashes[path]].add(class_name)

    seen = {}
    manifest = []
    counts = defaultdict(int)
    for class_name, day, src in photos:
        digest = hashes[src]
        if len(classes_by_hash[digest]) > 1:
            print(f"  skipping (identical file filed under both classes): {src}")
            continue
        if (class_name, digest) in seen:
            print(f"  skipping exact duplicate: {src.name} (same as {seen[(class_name, digest)]})")
            continue
        seen[(class_name, digest)] = src.name

        out_path = OUT_DIR / f"day{day}" / class_name / f"{src.stem}.jpg"
        if out_path.exists():
            # Two different source files share a stem (e.g. IMG_0812.HEIC / .JPG).
            out_path = out_path.with_name(f"{src.stem}_{digest[:6]}.jpg")
        camera, (w, h) = convert(src, out_path)
        manifest.append({
            "day": day, "class": class_name, "file": out_path.name,
            "source_file": src.name, "source_format": src.suffix.lower().lstrip("."),
            "camera": camera, "source_width": w, "source_height": h,
        })
        counts[(day, class_name)] += 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(OUT_DIR / "manifest.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(manifest[0]))
        writer.writeheader()
        writer.writerows(manifest)

    print(f"\nwrote {len(manifest)} images + manifest.csv to {OUT_DIR}")
    for (day, class_name), n in sorted(counts.items()):
        print(f"  day{day}/{class_name}: {n}")


if __name__ == "__main__":
    main()
