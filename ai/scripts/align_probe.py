"""Probe (C-003): does rotating every box crop tip-up (alignment, step 3) keep the
leaf signal? Same photos, embeddings and probes as crop_probe.py / mask_probe.py.

  box crop      as before (box + 8% margin, gray-world + CLAHE)
  aligned crop  the same, but the photo is first rotated so the leaf's tip points up
                (long axis from the traced outline, tip end labelled by a person:
                annotations/tip_labels.csv), and the rotated box is cropped

Decided BEFORE running. Alignment goes on to real training only if:
  leaf score >= box crop leaf score - 0.05
Also reported: session, day, LOPO, XR dry-photo leaf score.

Usage: python scripts/align_probe.py   (writes experiments/align_probe/)
"""
import csv
import json
import time
from pathlib import Path

import numpy as np
from PIL import Image

import crop_probe as cp
import preprocess_probe as pp
from align_leaves import aligned_input
from leaf_mask import masked_leaf_input

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "align_probe"
TIPS = HERE / "annotations" / "tip_labels.csv"


def tip_rotations():
    return {r["photo"]: float(r["final_rotate_deg"]) for r in csv.DictReader(open(TIPS, encoding="utf-8"))
            if r["final_rotate_deg"] != ""}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "sheets").mkdir(exist_ok=True)
    t0 = time.time()
    rows, dropped = cp.attach_boxes(pp.load_rows())
    rot = tip_rotations()
    print(f"{len(rows)} photos (vivo excluded); {sum(r['photo_key'] in rot for r in rows)} with a tip label")

    results = []
    for name, aligned in (("box crop", False), ("aligned box crop (tip up)", True)):
        t = time.time()
        imgs = []
        for r in rows:
            im = Image.open(r["path"]).convert("RGB")
            if aligned and r["photo_key"] in rot:
                imgs.append(aligned_input(im, r["box"], rot[r["photo_key"]], cp.MARGIN, pp.SIZE, cp.FILL, resample=Image.LANCZOS))
            else:
                imgs.append(masked_leaf_input(im, None, r["box"], cp.MARGIN, pp.SIZE, cp.FILL, resample=Image.LANCZOS))
        imgs = np.stack(imgs).astype(np.float32)
        pp.contact_sheet(imgs, rows, OUT / "sheets" / ("aligned.jpg" if aligned else "box.jpg"))
        E = pp.embed(imgs)
        res = {"variant": name, **pp.run_probes(E, rows), "xr_wet_split": cp.wet_split_leaf(E, rows),
               "seconds": round(time.time() - t, 1)}
        results.append(res)
        print(f"{name:<28} session {res['session']:.3f}  day {res['day']:.3f}  leaf {res['leaf']:.3f}  lopo {res['lopo']:.3f}  "
              f"XR dry {res['xr_wet_split']['dry']['bacc']:.3f}", flush=True)

    box, al = results
    passed = al["leaf"] >= box["leaf"] - 0.05
    print(f"\nrule: leaf {al['leaf'] - box['leaf']:+.3f} (need >= -0.05) -> {'PASS: go to training' if passed else 'FAIL'}")
    json.dump({"results": results, "passed": passed, "n": len(rows), "dropped": dropped}, open(OUT / "results.json", "w"), indent=2)
    print(f"done in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
