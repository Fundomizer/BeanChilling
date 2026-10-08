"""Third pass: after zooming into each cropped image at full resolution
(the earlier passes were checked against small thumbnails, which hid how
much hand was still in frame), several images still showed a hand at the
crop edge. Applies further crops on top of the already-cropped image, and
also catches a few corner cases (hand tucked in a corner, needing a crop
on two sides) that the first pass missed because the earlier contact-sheet
review was at too low a resolution to see them.
"""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent.parent
DATA_FIELD_DIR = HERE / "data_field"

# (side, fraction) or a list of them applied in order
ROBUSTA_CROPS = {
    "IMG_3859": [("bottom", 0.30)],
    "IMG_3861": [("bottom", 0.30)],
    "IMG_3863": [("bottom", 0.28)],
    "IMG_3871": [("bottom", 0.28)],
    "IMG_3876": [("bottom", 0.20), ("left", 0.18)],
    "IMG_3878": [("left", 0.20), ("top", 0.10)],
    "IMG_3886": [("top", 0.18), ("left", 0.15)],
    "IMG_3892": [("top", 0.15), ("left", 0.10)],
    "IMG_3905": [("bottom", 0.15), ("left", 0.15)],
}

ARABICA_CROPS = {
    "IMG_0701": [("bottom", 0.10), ("left", 0.12)],
    "IMG_0702(1)": [("bottom", 0.10), ("left", 0.12)],
}


def apply_crop(path: Path, side: str, fraction: float):
    img = Image.open(path)
    w, h = img.size
    if side == "top":
        box = (0, int(h * fraction), w, h)
    elif side == "bottom":
        box = (0, 0, w, int(h * (1 - fraction)))
    elif side == "left":
        box = (int(w * fraction), 0, w, h)
    elif side == "right":
        box = (0, 0, int(w * (1 - fraction)), h)
    else:
        raise ValueError(side)
    img.crop(box).save(path, "JPEG", quality=95)


def main():
    for class_name, crops in (("robusta", ROBUSTA_CROPS), ("arabica", ARABICA_CROPS)):
        class_dir = DATA_FIELD_DIR / class_name
        for stem, steps in crops.items():
            path = class_dir / f"{stem}.jpg"
            if not path.exists():
                print(f"  MISSING: {path}")
                continue
            for side, fraction in steps:
                apply_crop(path, side, fraction)
            print(f"{class_name}/{stem}.jpg: {steps}")


if __name__ == "__main__":
    main()
