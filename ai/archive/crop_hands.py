"""One-off cleanup for the first SAMCIS/Domolpos on-site batch: a visual
review of data_field/ found that most Robusta photos (and a few Arabica
ones) show a hand pinching the leaf up to the camera, while Arabica photos
are almost all shot in-situ on the branch with no hand -- i.e. "hand in
frame" was a near-perfect proxy for the Robusta label, the same kind of
shortcut a ResNet exploits instead of learning real leaf morphology.

Each entry below is a manual crop decision made by looking at the actual
photo (not automated hand detection) -- CROPS maps an image stem to
(side, fraction): the fraction of the image to cut off that side to
remove the hand from frame. Applied directly to data_field/ in place
(raw_field/ originals are untouched, so this can be re-derived by rerunning
prepare_field_data.py + this script).
"""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent.parent
DATA_FIELD_DIR = HERE / "data_field"

ROBUSTA_CROPS = {
    "IMG_3859": ("bottom", 0.22),
    "IMG_3861": ("bottom", 0.20),
    "IMG_3863": ("bottom", 0.20),
    "IMG_3870": ("top", 0.15),
    "IMG_3871": ("bottom", 0.25),
    "IMG_3878": ("top", 0.20),
    "IMG_3880": ("top", 0.15),
    "IMG_3882": ("left", 0.22),
    "IMG_3884": ("top", 0.15),
    "IMG_3886": ("top", 0.15),
    "IMG_3889": ("bottom", 0.20),
    "IMG_3892": ("top", 0.12),
    "IMG_3893": ("bottom", 0.18),
    "IMG_3895": ("bottom", 0.18),
    "IMG_3900": ("top", 0.14),
    "IMG_3903": ("bottom", 0.22),
    "IMG_3909": ("top", 0.15),
    "IMG_3910": ("bottom", 0.18),
}

ARABICA_CROPS = {
    "IMG_0701": ("bottom", 0.15),
    "IMG_0702(1)": ("bottom", 0.15),
    "IMG_0725": ("top", 0.12),
    "IMG_0727": ("top", 0.14),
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
            print(f"{class_name}/{stem}.jpg: cropped {fraction:.0%} off {side}")


if __name__ == "__main__":
    main()
