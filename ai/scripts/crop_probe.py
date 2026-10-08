"""Does cutting the photo down to the leaf (the hand-drawn boxes in
annotations/leaf_boxes.csv) remove the phone/day session signal that
pixel normalisation alone could not (see preprocess_probe.py)?

Same photos, embeddings and probes as preprocess_probe.py, so the numbers are
directly comparable. Crops:
  * every box gets the same margin: 8% of its longer side, on every side,
    clamped to the photo;
  * the crop is scaled so its longer side is 224 px and centred on a 224x224
    neutral-grey square -- never stretched, never trimmed, so leaf shape, tip
    and margins are untouched.
Photos excluded as out of focus or marked unusable while boxing are left out
of every variant, including a full-photo baseline re-run on the same subset.

Decided BEFORE running (same rule as preprocess_probe.py, against the
full-photo baseline on this subset):
  promising = session <= baseline session - 0.15  AND  leaf >= baseline leaf - 0.05
Also reported, not judged: the leaf probe re-scored on dry-only and on
wet-only iPhone XR photos (boxing found 49% of XR Arabica and 78% of XR
Robusta wet, so "wet = Robusta" alone would score ~0.64 there), and how far
the boxing flags alone predict the variety.

Usage: python scripts/crop_probe.py   (writes experiments/crop_probe/)
"""
import csv
import json
import re
import time
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

import preprocess_probe as pp

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "crop_probe"
ANN = HERE / "annotations"
FILL = np.array([124, 116, 104], np.float32) / 255  # ImageNet mean colour
MARGIN = 0.08
FLAGS = ("tip_cut", "base_cut", "object_in_box", "wet", "shadow")


def day_folders():
    """(class, day number) -> folder name under Picture For Training."""
    out = {}
    for cls in ("Arabica", "Robusta"):
        for d in (pp.SOURCE_ROOT / cls).iterdir():
            m = pp.DAY_DIR.match(d.name)
            if d.is_dir() and m:
                out[(cls.lower(), int(m.group(1)))] = f"{cls}/{d.name}"
    return out


def attach_boxes(rows):
    boxes = {r["photo"]: r for r in csv.DictReader(open(ANN / "leaf_boxes.csv", encoding="utf-8"))}
    excluded = {r["photo"] for r in csv.DictReader(open(ANN / "excluded_photos.csv", encoding="utf-8"))}
    folders = day_folders()
    kept, dropped = [], Counter()
    for r in rows:
        key = f'{folders[(r["class"], int(r["day"]))]}/{r["source_file"]}'
        b = boxes.get(key)
        if key in excluded:
            dropped["out of focus"] += 1
        elif b is None:
            dropped["no box"] += 1
        elif b["status"] != "ok":
            dropped["unusable"] += 1
        else:
            r["box"] = tuple(float(b[k]) for k in ("x0", "y0", "x1", "y1"))
            r["photo_key"] = key  # path under Picture For Training, as in the annotation files
            for f in FLAGS:
                r[f] = str(b.get(f) or "") == "1"
            kept.append(r)
    return kept, dropped


def leaf_crop(path, box):
    im = Image.open(path).convert("RGB")
    W, H = im.size
    x0, y0, x1, y1 = box[0] * W, box[1] * H, box[2] * W, box[3] * H
    m = MARGIN * max(x1 - x0, y1 - y0)
    x0, y0, x1, y1 = max(0, x0 - m), max(0, y0 - m), min(W, x1 + m), min(H, y1 + m)
    c = im.crop((round(x0), round(y0), round(x1), round(y1)))
    s = pp.SIZE / max(c.size)
    c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
    out = np.empty((pp.SIZE, pp.SIZE, 3), np.float32)
    out[:] = FILL
    ox, oy = (pp.SIZE - c.width) // 2, (pp.SIZE - c.height) // 2
    out[oy:oy + c.height, ox:ox + c.width] = np.asarray(c, np.float32) / 255
    return out, (ox, oy, c.width, c.height)


def leaf_only(fn, region):
    """Apply a preprocessing step to the leaf crop only, keeping the grey padding grey
    (otherwise colour/contrast normalisation would be computed partly from padding)."""
    ox, oy, w, h = region

    def f(x):
        y = x.copy()
        y[oy:oy + h, ox:ox + w] = fn(np.ascontiguousarray(x[oy:oy + h, ox:ox + w]))
        return y
    return f


def wet_split_leaf(E, rows):
    """Leaf probe on iPhone XR photos, scored separately on dry and wet ones
    (trained by cross-validation within each subset; tiny samples, read loosely)."""
    out = {}
    phone = np.array([r["phone"] for r in rows])
    cls = np.array([r["class"] for r in rows])
    wet = np.array([r["wet"] for r in rows])
    for name, m in (("dry", (phone == "XR") & ~wet), ("wet", (phone == "XR") & wet)):
        y = (cls[m] == "robusta").astype(int)
        n = Counter(y.tolist())
        if min(n.get(0, 0), n.get(1, 0)) < 5:
            out[name] = {"bacc": None, "n_arabica": n.get(0, 0), "n_robusta": n.get(1, 0)}
            continue
        s = pp.cv_scores(E[m], y, repeats=10)
        out[name] = {"bacc": float(s.mean()), "sd": float(s.std()), "n_arabica": n.get(0, 0), "n_robusta": n.get(1, 0)}
    return out


def flags_only(rows):
    """How well do the boxing flags alone predict the variety? (per phone, balanced accuracy)"""
    X = np.array([[float(r[f]) for f in FLAGS] for r in rows])
    y = np.array([int(r["class"] == "robusta") for r in rows])
    phone = np.array([r["phone"] for r in rows])
    res = {}
    for ph in ("XR", "12mini", "15"):
        m = phone == ph
        res[ph] = float(pp.cv_scores(X[m], y[m], repeats=10).mean())
    res["all (XR+12mini+15)"] = float(pp.cv_scores(X[np.isin(phone, ["XR", "12mini", "15"])],
                                                  y[np.isin(phone, ["XR", "12mini", "15"])], repeats=10).mean())
    return res


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "sheets").mkdir(exist_ok=True)
    t0 = time.time()
    rows, dropped = attach_boxes(pp.load_rows())
    print(f"{len(rows)} photos (vivo excluded; dropped: {dict(dropped)})")

    full = np.stack([pp.square224(r["path"]) for r in rows])
    crops, regions = zip(*(leaf_crop(r["path"], r["box"]) for r in rows))
    crops = np.stack(crops)
    print(f"loaded in {time.time() - t0:.0f}s")

    hm = pp.HistMatch(np.concatenate([c[oy:oy + h, ox:ox + w].reshape(-1, 3)
                                      for c, (ox, oy, w, h) in zip(crops, regions)])[None])
    variants = {
        "full photo (same subset)": (full, None),
        "leaf crop": (crops, None),
        "leaf crop + grayscale+clahe": (crops, pp.compose(pp.grayscale, pp.clahe)),
        "leaf crop + gray_world+clahe": (crops, pp.compose(pp.gray_world, pp.clahe)),
        "leaf crop + hist_match": (crops, hm),
        "leaf crop + retinex": (crops, pp.retinex),
        "leaf crop + retinex+grayscale": (crops, pp.compose(pp.retinex, pp.grayscale)),
    }

    results = []
    for name, (base, fn) in variants.items():
        t = time.time()
        if fn is None:
            imgs = base
        else:
            imgs = np.stack([leaf_only(fn, reg)(x) for x, reg in zip(base, regions)]).astype(np.float32)
        safe = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")
        pp.contact_sheet(imgs, rows, OUT / "sheets" / f"{safe}.jpg")
        E = pp.embed(imgs)
        res = {"variant": name, **pp.run_probes(E, rows), "xr_wet_split": wet_split_leaf(E, rows),
               "seconds": round(time.time() - t, 1)}
        results.append(res)
        ws = res["xr_wet_split"]
        fmt = lambda d: "n/a" if d["bacc"] is None else f'{d["bacc"]:.3f}'
        print(f"{name:<32} session {res['session']:.3f}  day {res['day']:.3f}  leaf {res['leaf']:.3f}  "
              f"lopo {res['lopo']:.3f}  | XR dry {fmt(ws['dry'])} wet {fmt(ws['wet'])}  ({res['seconds']}s)", flush=True)

    b = results[0]
    for r in results:
        r["promising"] = (r["session"] <= b["session"] - 0.15) and (r["leaf"] >= b["leaf"] - 0.05)
    flags = flags_only(rows)
    print("\nboxing flags alone -> variety (balanced acc.):", {k: round(v, 3) for k, v in flags.items()})
    print("XR wet split sizes:", {k: (v["n_arabica"], v["n_robusta"]) for k, v in b["xr_wet_split"].items()})
    json.dump({"results": results, "flags_only": flags, "dropped": dropped, "n": len(rows), "margin": MARGIN},
              open(OUT / "results.json", "w"), indent=2)
    print(f"\ndone in {time.time() - t0:.0f}s; promising: {[r['variant'] for r in results if r['promising']] or 'none'}")


if __name__ == "__main__":
    main()
