"""Second pass on top of crop_hands.py: after reviewing the first crop
result, a handful of images still showed a hand sliver at the crop edge
(the hand wasn't purely on one side, so one crop didn't fully clear it).
Applies an additional crop on top of the already-cropped data_field/ image.
"""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent.parent
DATA_FIELD_DIR = HERE / "data_field"

ROBUSTA_CROPS = {
    "IMG_3859": ("bottom", 0.06),
    "IMG_3861": ("bottom", 0.06),
    "IMG_3878": ("left", 0.15),
    "IMG_3882": ("top", 0.12),
    "IMG_3889": ("left", 0.20),
    "IMG_3892": ("left", 0.22),
    "IMG_3900": ("top", 0.08),
    "IMG_3909": ("top", 0.20),
}

ARABICA_CROPS = {
    "IMG_0701": ("bottom", 0.08),
    "IMG_0702(1)": ("bottom", 0.08),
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
        for stem, (side, fraction) in crops.items():
            path = class_dir / f"{stem}.jpg"
            if not path.exists():
                print(f"  MISSING: {path}")
                continue
            apply_crop(path, side, fraction)
            print(f"{class_name}/{stem}.jpg: cropped additional {fraction:.0%} off {side}")


if __name__ == "__main__":
    main()
