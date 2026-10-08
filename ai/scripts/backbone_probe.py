"""Probe (B-001): do PlantNet-300K ResNet-18 features carry more variety signal than
ImageNet ResNet-18 features? Same photos, input and probes as crop_probe.py's best
variant (leaf box + 8% margin, grey-padded square, gray-world + CLAHE on the leaf);
only the frozen backbone that turns each photo into 512 numbers changes.

Why: Afifi et al. (2021), the paper's ResNet-18 source, re-trained the backbone on a
large plant dataset before fitting a head on coffee leaves; ours only knows ImageNet
(literature review L-001).

Decided BEFORE running. PlantNet goes on to real training (T-005) unless it is
clearly worse, i.e. it goes on only if BOTH:
  1. leaf score (iPhone XR, both varieties same session) >= ImageNet's - 0.05
  2. leave-one-phone-out score >= ImageNet's - 0.05
The probe only screens; real training is the judge. Also reported: session and day
scores (lower = less shortcut signal), and the leaf score within dry XR photos.

Usage: python scripts/backbone_probe.py   (writes experiments/backbone_probe/)
"""
import json
import time
from pathlib import Path

import numpy as np
import torch

import backbones
import crop_probe as cp
import preprocess_probe as pp

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "backbone_probe"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    rows, dropped = cp.attach_boxes(pp.load_rows())
    print(f"{len(rows)} photos (vivo excluded; dropped: {dict(dropped)})")
    crops, regions = zip(*(cp.leaf_crop(r["path"], r["box"]) for r in rows))
    norm = pp.compose(pp.gray_world, pp.clahe)
    imgs = np.stack([cp.leaf_only(norm, reg)(x) for x, reg in zip(crops, regions)]).astype(np.float32)
    print(f"loaded in {time.time() - t0:.0f}s")

    results = []
    for name in ("imagenet", "plantnet"):
        t = time.time()
        net = backbones.resnet18(name).eval().to(pp.DEVICE)
        net.fc = torch.nn.Identity()
        pp.net = net  # pp.embed reads this module global
        E = pp.embed(imgs)
        res = {"backbone": name, **pp.run_probes(E, rows), "xr_wet_split": cp.wet_split_leaf(E, rows),
               "seconds": round(time.time() - t, 1)}
        results.append(res)
        dry = res["xr_wet_split"]["dry"]["bacc"]
        print(f"{name:<9} session {res['session']:.3f}  day {res['day']:.3f}  leaf {res['leaf']:.3f}  "
              f"lopo {res['lopo']:.3f} {({k: round(v, 3) for k, v in res['lopo_per_phone'].items()})}  "
              f"XR dry {'n/a' if dry is None else f'{dry:.3f}'}  ({res['seconds']}s)", flush=True)

    a, b = results
    go = (b["leaf"] >= a["leaf"] - 0.05) and (b["lopo"] >= a["lopo"] - 0.05)
    print(f"\nPlantNet vs ImageNet: leaf {b['leaf'] - a['leaf']:+.3f}, lopo {b['lopo'] - a['lopo']:+.3f}  "
          f"-> {'GO to real training' if go else 'STOP (clearly worse)'} (pre-declared rule)")
    json.dump({"results": results, "go": go, "n": len(rows), "dropped": dropped},
              open(OUT / "results.json", "w"), indent=2)
    print(f"done in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
