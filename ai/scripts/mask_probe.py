"""Probe (C-002): does the reviewed padded leaf mask remove what the box crop
leaves behind (background corners, fingers/shoes inside the box) without
hurting the leaf? Same photos, embeddings and probes as crop_probe.py.

  box crop      as in crop_probe.py (box + 8% margin, grey-padded square)
  padded mask   same crop, but everything outside the reviewed padded mask is
                grey first; photos whose mask was rejected stay a box crop

Both get gray-world + CLAHE on the leaf crop (T-001's winning setup).

Decided BEFORE running. The padded mask goes on to real training only if BOTH:
  1. leaf score >= box crop leaf score - 0.05
  2. objects in the box become harder to detect: the "object_in_box" flag's
     probe (balanced accuracy from the image) drops by >= 0.05
Also reported: session, day, LOPO, and the leaf score within dry XR photos.

Usage: python scripts/mask_probe.py   (writes experiments/mask_probe/)
"""
import json
import time
from pathlib import Path

import numpy as np
from PIL import Image

import crop_probe as cp
import preprocess_probe as pp
from leaf_mask import masked_leaf_input, padded_mask_for

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "mask_probe"


def crop(path, box, mask_key=None):
    im = Image.open(path).convert("RGB")
    mask = padded_mask_for(mask_key, box, im.size) if mask_key is not None else None
    return masked_leaf_input(im, mask, box, cp.MARGIN, pp.SIZE, cp.FILL, resample=Image.LANCZOS)


def flag_probe(E, rows, flag):
    y = np.array([int(r[flag]) for r in rows])
    return float(pp.cv_scores(E, y, repeats=5).mean())


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "sheets").mkdir(exist_ok=True)
    t0 = time.time()
    rows, dropped = cp.attach_boxes(pp.load_rows())
    from leaf_mask import verdict
    n_acc = sum(verdict(r["photo_key"]) == "accept" for r in rows)
    print(f"{len(rows)} photos (vivo excluded); {n_acc} with an accepted mask, {len(rows) - n_acc} stay box crops")

    results = []
    for name, use_mask in (("box crop", False), ("padded mask (accepted) / box (rejected)", True)):
        t = time.time()
        imgs = np.stack([crop(r["path"], r["box"], r["photo_key"] if use_mask else None) for r in rows]).astype(np.float32)
        pp.contact_sheet(imgs, rows, OUT / "sheets" / ("mask.jpg" if use_mask else "box.jpg"))
        E = pp.embed(imgs)
        res = {"variant": name, **pp.run_probes(E, rows), "xr_wet_split": cp.wet_split_leaf(E, rows),
               "object_probe": flag_probe(E, rows, "object_in_box"), "seconds": round(time.time() - t, 1)}
        results.append(res)
        print(f"{name:<42} session {res['session']:.3f}  day {res['day']:.3f}  leaf {res['leaf']:.3f}  lopo {res['lopo']:.3f}  "
              f"object-in-box detectable {res['object_probe']:.3f}  XR dry {res['xr_wet_split']['dry']['bacc']:.3f}", flush=True)

    box, mask = results
    passed = (mask["leaf"] >= box["leaf"] - 0.05) and (mask["object_probe"] <= box["object_probe"] - 0.05)
    print(f"\nrule: leaf {mask['leaf'] - box['leaf']:+.3f} (need >= -0.05), object detectability "
          f"{mask['object_probe'] - box['object_probe']:+.3f} (need <= -0.05) -> {'PASS: go to training' if passed else 'FAIL'}")
    json.dump({"results": results, "passed": passed, "n": len(rows), "n_masked": n_acc, "dropped": dropped},
              open(OUT / "results.json", "w"), indent=2)
    print(f"done in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
