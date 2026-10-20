"""Probe (C-004): does a larger input (320 px instead of 224) carry more variety signal?
Same photos, crop (leaf box + 8% margin, grey-padded square), gray-world + CLAHE and
probes as crop_probe.py; only the square's size changes. ImageNet ResNet-18 ends in
global average pooling, so it takes any input size unchanged.

Why: wavy margins and coarse texture (the paper's named cues, Subroto 2024) are fine
details that shrinking a ~680 px leaf to 224 px may blur (literature review L-001).

Decided BEFORE running. Only 320 px is the candidate (448 px is reported, not judged,
so the training candidate is not picked as the best of several). 320 px goes on to
real training unless it is clearly worse, i.e. only if BOTH:
  1. leaf score >= 224 px's - 0.05
  2. leave-one-phone-out score >= 224 px's - 0.05

Usage: python scripts/resolution_probe.py   (writes experiments/resolution_probe/)
"""
import json
import time
from pathlib import Path

import numpy as np

import crop_probe as cp
import preprocess_probe as pp

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "resolution_probe"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    rows, dropped = cp.attach_boxes(pp.load_rows())
    print(f"{len(rows)} photos (vivo excluded; dropped: {dict(dropped)})")
    norm = pp.compose(pp.gray_world, pp.clahe)

    results = []
    for size in (224, 320, 448):
        t = time.time()
        pp.SIZE = size  # cp.leaf_crop reads this module global
        crops, regions = zip(*(cp.leaf_crop(r["path"], r["box"]) for r in rows))
        imgs = np.stack([cp.leaf_only(norm, reg)(x) for x, reg in zip(crops, regions)]).astype(np.float32)
        E = pp.embed(imgs)
        res = {"size": size, **pp.run_probes(E, rows), "xr_wet_split": cp.wet_split_leaf(E, rows),
               "seconds": round(time.time() - t, 1)}
        results.append(res)
        dry = res["xr_wet_split"]["dry"]["bacc"]
        print(f"{size} px  session {res['session']:.3f}  day {res['day']:.3f}  leaf {res['leaf']:.3f}  "
              f"lopo {res['lopo']:.3f} {({k: round(v, 3) for k, v in res['lopo_per_phone'].items()})}  "
              f"XR dry {'n/a' if dry is None else f'{dry:.3f}'}  ({res['seconds']}s)", flush=True)

    a, b = results[0], results[1]
    go = (b["leaf"] >= a["leaf"] - 0.05) and (b["lopo"] >= a["lopo"] - 0.05)
    print(f"\n320 vs 224: leaf {b['leaf'] - a['leaf']:+.3f}, lopo {b['lopo'] - a['lopo']:+.3f}  "
          f"-> {'GO to real training' if go else 'STOP (clearly worse)'} (pre-declared rule)")
    json.dump({"results": results, "go": go, "n": len(rows), "dropped": dropped},
              open(OUT / "results.json", "w"), indent=2)
    print(f"done in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
