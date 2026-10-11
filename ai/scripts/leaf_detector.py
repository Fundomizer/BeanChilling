"""Leaf detector (D-001): a YOLO model that draws the leaf box automatically, trained on
the hand-drawn boxes (annotations/leaf_boxes.csv). Needed because the best classifier
input is the leaf crop (T-001): the app must crop a farmer's photo the same way, and the
next photo round can be pre-boxed instead of boxed from scratch. An addition to the
paper (which names only ResNet-18) to be disclosed; the paper's own review cites BrewQen
using YOLOv5 on coffee leaves. One class, "leaf"; it never sees the variety.

Data: the day-folder photos (data_field_days, already EXIF-rotated, 1024 px short side)
with an "ok" hand box. vivo photos are NOT used (final test set: not used to train,
tune or choose anything, the detector included).

Evaluation, leave-one-phone-out like the classifier: for each of XR / 12 mini / 15, a
detector is trained on every other non-vivo phone and run on the held-out phone. Per
photo the highest-confidence box is kept (none found -> the whole photo, counted).

Decided BEFORE running. The detector is usable for crops only if, pooled over the three
held-out phones, BOTH hold:
  1. median IoU with the hand box >= 0.85
  2. >= 90% of photos have "coverage" >= 0.95: the share of the hand box that lies
     inside the detector box once the crop's 8% margin is added (a crop that cuts off
     the tip or base loses one of the paper's cues; extra background matters less)
Then a classifier check (T-008 in train_crop_lopo.py) trains on hand boxes and tests
on these detector boxes, as the app would.

Fixed settings (not tuned): yolo11n, COCO-pretrained, 640 px, 60 epochs, batch 16,
seed 0, ultralytics' default augmentation.

Usage: python scripts/leaf_detector.py          (folds + evaluation; writes experiments/leaf_detector/
                                                 and annotations/yolo_boxes_lopo.csv)
       python scripts/leaf_detector.py final    (one detector on all non-vivo photos -> models/leaf_detector.pt)
       python scripts/leaf_detector.py prebox   (final detector on data_round2/ -> annotations/leaf_boxes_round2_pre.csv,
                                                 shown by box_leaves.py round2 for a person to accept or redraw;
                                                 --all: data_round2_all/; photos already pre-boxed are skipped)
"""
import csv
import json
import shutil
import sys
import time
from pathlib import Path

import numpy as np

import crop_probe as cp
import preprocess_probe as pp

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "leaf_detector"
DATA = OUT / "yolo_data"
PHONES = ("XR", "12mini", "15")
SETTINGS = dict(imgsz=640, epochs=60, batch=16, seed=0, deterministic=True, workers=0, verbose=False, plots=False)


def rows_with_boxes():
    rows, dropped = cp.attach_boxes(pp.load_rows())  # vivo already excluded by load_rows
    return rows, dropped


def write_split(name, rows):
    """YOLO folder for one image set: images/<name>/*.jpg + labels/<name>/*.txt."""
    for sub in ("images", "labels"):
        (DATA / sub / name).mkdir(parents=True, exist_ok=True)
    for k, r in enumerate(rows):
        stem = f"{k:04d}"
        shutil.copyfile(r["path"], DATA / "images" / name / f"{stem}.jpg")
        x0, y0, x1, y1 = r["box"]
        (DATA / "labels" / name / f"{stem}.txt").write_text(
            f"0 {(x0 + x1) / 2:.6f} {(y0 + y1) / 2:.6f} {x1 - x0:.6f} {y1 - y0:.6f}\n")


def dataset_yaml(train, val):
    y = OUT / f"data_{train}.yaml"
    y.write_text(f"path: {DATA.as_posix()}\ntrain: images/{train}\nval: images/{val}\nnames:\n  0: leaf\n")
    return y


def train(yaml_path, name):
    from ultralytics import YOLO
    model = YOLO("yolo11n.pt")
    model.train(data=str(yaml_path), project=str(OUT / "runs"), name=name, exist_ok=True, **SETTINGS)
    return OUT / "runs" / name / "weights" / "best.pt"


def predict_boxes(weights, rows, with_conf=False):
    """Highest-confidence box per photo as fractions (x0, y0, x1, y1); None if nothing found.
    with_conf=True: (box, confidence) pairs instead, (None, 0.0) if nothing found."""
    from ultralytics import YOLO
    model = YOLO(str(weights))
    out = []
    for r in rows:
        res = model.predict(str(r["path"]), imgsz=SETTINGS["imgsz"], conf=0.05, verbose=False)[0]
        if len(res.boxes) == 0:
            out.append((None, 0.0) if with_conf else None)
            continue
        k = int(res.boxes.conf.argmax())
        b = tuple(res.boxes.xyxyn[k].tolist())
        out.append((b, float(res.boxes.conf[k])) if with_conf else b)
    return out


def iou(a, b):
    ix = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    return inter / (area(a) + area(b) - inter)


def coverage(hand, det, size):
    """Share of the hand box inside the detector box after the crop margin is added
    (margin = 8% of the box's longer side in pixels, as crop_leaf does)."""
    W, H = size
    m = cp.MARGIN * max((det[2] - det[0]) * W, (det[3] - det[1]) * H)
    d = (det[0] - m / W, det[1] - m / H, det[2] + m / W, det[3] + m / H)
    ix = max(0, min(hand[2], d[2]) - max(hand[0], d[0]))
    iy = max(0, min(hand[3], d[3]) - max(hand[1], d[1]))
    return ix * iy / ((hand[2] - hand[0]) * (hand[3] - hand[1]))


def main_lopo():
    from PIL import Image
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    rows, dropped = rows_with_boxes()
    phone = np.array([r["phone"] for r in rows])
    print(f"{len(rows)} photos with a hand box (vivo excluded; dropped {dict(dropped)}); phones {dict(zip(*np.unique(phone, return_counts=True)))}")
    if DATA.exists():
        shutil.rmtree(DATA)
    per_photo = []
    for held in PHONES:
        tr = [r for r in rows if r["phone"] != held]
        te = [r for r in rows if r["phone"] == held]
        write_split(f"not_{held}", tr)
        write_split(f"only_{held}", te)
        t = time.time()
        weights = train(dataset_yaml(f"not_{held}", f"only_{held}"), f"heldout_{held}")
        boxes = predict_boxes(weights, te)
        for r, b in zip(te, boxes):
            size = Image.open(r["path"]).size
            found = b is not None
            b = b or (0.0, 0.0, 1.0, 1.0)
            per_photo.append({"photo_key": r["photo_key"], "phone": held, "class": r["class"], "found": int(found),
                              "x0": b[0], "y0": b[1], "x1": b[2], "y1": b[3],
                              "iou": iou(r["box"], b), "coverage": coverage(r["box"], b, size)})
        pp_ = [p for p in per_photo if p["phone"] == held]
        print(f"held out {held}: {len(te)} photos, trained on {len(tr)}  median IoU {np.median([p['iou'] for p in pp_]):.3f}  "
              f"coverage>=0.95 {np.mean([p['coverage'] >= 0.95 for p in pp_]):.1%}  not found {sum(1 - p['found'] for p in pp_)}  "
              f"({time.time() - t:.0f}s)", flush=True)

    ious = np.array([p["iou"] for p in per_photo])
    covs = np.array([p["coverage"] for p in per_photo])
    by_class = {c: {"median_iou": float(np.median([p["iou"] for p in per_photo if p["class"] == c])),
                    "coverage_ok": float(np.mean([p["coverage"] >= 0.95 for p in per_photo if p["class"] == c]))}
                for c in ("arabica", "robusta")}
    passed = bool(np.median(ious) >= 0.85 and np.mean(covs >= 0.95) >= 0.90)
    summary = {"n": len(per_photo), "median_iou": float(np.median(ious)), "coverage_ok": float(np.mean(covs >= 0.95)),
               "not_found": int(sum(1 - p["found"] for p in per_photo)), "by_class": by_class,
               "per_phone": {h: {"median_iou": float(np.median([p["iou"] for p in per_photo if p["phone"] == h])),
                                 "coverage_ok": float(np.mean([p["coverage"] >= 0.95 for p in per_photo if p["phone"] == h]))}
                             for h in PHONES},
               "passed": passed, "settings": SETTINGS, "total_seconds": round(time.time() - t0)}
    with open(HERE / "annotations" / "yolo_boxes_lopo.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(per_photo[0]))
        w.writeheader()
        w.writerows(per_photo)
    json.dump({"summary": summary, "per_photo": per_photo}, open(OUT / "results.json", "w"), indent=1)
    print(f"\npooled: median IoU {summary['median_iou']:.3f}, coverage>=0.95 {summary['coverage_ok']:.1%}, "
          f"by variety {by_class}\n-> {'PASSES' if passed else 'FAILS'} the pre-declared gate  ({summary['total_seconds']}s)")


def main_final():
    rows, _ = rows_with_boxes()
    write_split("all", rows)
    weights = train(dataset_yaml("all", "all"), "final")
    dest = HERE / "models" / "leaf_detector.pt"
    shutil.copyfile(weights, dest)
    print(f"final detector trained on {len(rows)} non-vivo photos -> {dest}")


def main_prebox():
    import round2_set as r2   # --all: the dataset with the extra phone
    data, out = r2.DATA, r2.PRE
    files = [r["file"] for r in csv.DictReader(open(data / "manifest.csv", encoding="utf-8"))]
    # photos already in the output (e.g. copied over from the run without the extra phone) are not predicted again
    done = {r["photo"]: r for r in csv.DictReader(open(out, encoding="utf-8"))} if out.exists() else {}
    todo = [fl for fl in files if fl not in done]
    found = predict_boxes(HERE / "models" / "leaf_detector.pt", [{"path": data / f} for f in todo], with_conf=True)
    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["photo", "x0", "y0", "x1", "y1", "conf"])
        w.writerows([r[k] for k in ("photo", "x0", "y0", "x1", "y1", "conf")] for r in done.values())
        w.writerows([fl, *(f"{v:.4f}" for v in b), f"{c:.3f}"] for fl, (b, c) in zip(todo, found) if b is not None)
    print(f"{sum(b is not None for b, _ in found)} of {len(todo)} photos pre-boxed ({len(done)} already in) -> {out}")


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    {"final": main_final, "prebox": main_prebox}.get(mode, main_lopo)()
