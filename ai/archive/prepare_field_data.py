"""Builds data_field/{arabica,robusta}/ from raw_field/{arabica,robusta}/ --
the on-site SAMCIS/Domolpos leaf photos (as opposed to prepare_data.py's
public-dataset pipeline into data/).

raw_field/arabica/ arrived as .JPG, raw_field/robusta/ arrived as .HEIC --
a perfect confound, since the model could learn "which codec" instead of
"which species" (the same failure mode as the BRACOL-vs-RoCoLe background
shortcut diagnose_domain_gap.py exists to catch, just introduced by our own
export process this time instead of by mixing two public datasets). Every
image, regardless of source format, is decoded and re-encoded through the
identical Pillow JPEG pipeline below (same RGB conversion, same quality,
EXIF stripped) so no format-specific artifact survives into data_field/.

Also re-checks for exact-duplicate source files by hash (belt-and-braces --
the known Robusta duplicates were already filtered when raw_field/ was
populated, but this guards against it happening again).

Usage: python scripts/prepare_field_data.py [raw_dir_name] [data_dir_name]
Defaults to raw_field/ -> data_field/; pass e.g. raw_field_v2 data_field_v2
to process a separate batch (a reshoot) without overwriting the first one.
"""
import hashlib
import sys
from pathlib import Path

from PIL import Image
import pillow_heif

pillow_heif.register_heif_opener()

HERE = Path(__file__).resolve().parent.parent
RAW_FIELD_DIR = HERE / (sys.argv[1] if len(sys.argv) > 1 else "raw_field")
DATA_FIELD_DIR = HERE / (sys.argv[2] if len(sys.argv) > 2 else "data_field")

JPEG_QUALITY = 95


def convert_class(class_name: str):
    src_dir = RAW_FIELD_DIR / class_name
    out_dir = DATA_FIELD_DIR / class_name
    out_dir.mkdir(parents=True, exist_ok=True)

    seen_hashes = {}
    copied = skipped_dupes = 0
    for src in sorted(src_dir.iterdir()):
        if not src.is_file():
            continue
        digest = hashlib.md5(src.read_bytes()).hexdigest()
        if digest in seen_hashes:
            print(f"  skipping exact duplicate: {src.name} (same as {seen_hashes[digest]})")
            skipped_dupes += 1
            continue
        seen_hashes[digest] = src.name

        with Image.open(src) as img:
            img = img.convert("RGB")
            out_path = out_dir / f"{src.stem}.jpg"
            img.save(out_path, "JPEG", quality=JPEG_QUALITY)
        copied += 1

    print(f"{class_name}: converted {copied} images to {out_dir} "
          f"({skipped_dupes} exact duplicates skipped)")


def main():
    for class_name in ("arabica", "robusta"):
        convert_class(class_name)


if __name__ == "__main__":
    main()
