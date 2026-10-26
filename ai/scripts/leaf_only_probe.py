"""E-005: leaf only, for BOTH the round-2 photos and the public leaves -- everything outside the leaf grey.

T-003 masked the September photos only (worse in training, 0.511 vs 0.549); E-002..E-004 pasted the public leaves
onto field photos while the round-2 photos stayed box crops. Here both get the same treatment, so the only thing
left in every input is the leaf itself.

Masks (T-003's definitions, leaf_mask.py / review_masks.py):
  round 2  Segment Anything (ViT-B) inside each hand box, best of its 3 outputs by SAM score; clean_mask (largest
           piece + pieces >= 10% of it, holes filled) and padded_mask (+3% of the box's longer side). NOT reviewed
           by a person (T-003's review rejected 26%), so this is a probe only; masks cached in data_round2_masks/.
  public   healthy RoCoLe (its hand outline) and peru (the colour threshold on the paper) -- public_data.leaf_mask,
           then the same clean_mask + padded_mask.
Input: masked_leaf_input -- box + 8% crop, gray-world + CLAHE, THEN everything outside the padded mask set to grey.
The box-crop references use the same function without a mask (identical leaf pixels).
Probe: frozen ResNet-18 features + the logistic probe, R-001's tree x held-out-phone splits, every label set.
"Public" in the box-crop arm = E-002's composites (the best public setup so far). vivo never loaded.

Decided 2026-10-27, BEFORE running:
  * leaf-only goes on to a person's mask review + full training only if masked "new + public" beats the better of
    box "new only" and box "new + composites" by >= 0.03, averaged over the three label sets, AND masked "public
    only" predicts Robusta for 20-80% of the round-2 photos (no background-style shortcut left);
  * masked "new only" vs box "new only" is reported as T-003's question on the round-2 photos (no rule).

  python scripts/leaf_only_probe.py    -> experiments/leaf_only/probe.json
"""
import csv
import json
import sys
import time
from collections import defaultdict
from pathlib import Path

import cv2
import numpy as np
import torch
from PIL import Image

sys.argv = sys.argv[:1] + ["dev"]   # train_round2 reads its mode from the command line
import crop_probe as cp
import preprocess_probe as pp
import public_data as pd_
import train_round2 as t
from leaf_mask import masked_leaf_input
from review_masks import clean_mask, padded_mask

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "leaf_only"
MASKS = HERE / "data_round2_masks"


def sam_masks(rows):
    """Make the raw SAM mask of every round-2 photo (cached PNG, 0/255, the photo's size); returns the PNG paths."""
    from segment_anything import SamPredictor, sam_model_registry
    MASKS.mkdir(exist_ok=True)
    todo = [r for r in rows if not (MASKS / (Path(r["file"]).stem + ".png")).exists()]
    if todo:
        sam = sam_model_registry["vit_b"](checkpoint=str(HERE / "models" / "sam_vit_b_01ec64.pth")).to(pp.DEVICE)
        pred = SamPredictor(sam)
        for k, r in enumerate(todo):
            img = np.asarray(Image.open(r["path"]).convert("RGB"))
            h, w = img.shape[:2]
            box = np.array([r["box"][0] * w, r["box"][1] * h, r["box"][2] * w, r["box"][3] * h]).round()
            pred.set_image(img)
            masks, scores, _ = pred.predict(box=box, multimask_output=True)
            Image.fromarray(masks[int(np.argmax(scores))].astype(np.uint8) * 255).save(MASKS / (Path(r["file"]).stem + ".png"))
            if k % 100 == 0:
                print(f"  SAM {k}/{len(todo)}", flush=True)
        del sam
        torch.cuda.empty_cache()
    return [MASKS / (Path(r["file"]).stem + ".png") for r in rows]


def public_leaves():
    """Healthy public photos (not composites) with their padded leaf masks."""
    c = json.load(open(pd_.RAW / "rocole" / "RoCoLE-coco.json", encoding="utf-8"))
    ann = {a["image_id"]: a for a in c["annotations"]}
    polys = {im["file_name"].rsplit("-", 1)[-1]: [tuple(p) for p in np.reshape(ann[im["id"]]["segmentation"][0], (-1, 2))]
             for im in c["images"]}
    rows = [r for r in csv.DictReader(open(pd_.manifest("healthy"), encoding="utf-8")) if r["status"] == "ok"]
    out = []
    for r in rows:
        box = tuple(float(r[k]) for k in ("x0", "y0", "x1", "y1"))
        out.append({"class": r["variety"], "phone": r["source"], "path": pd_.OUT / r["file"], "box": box,
                    "mask": lambda r=r, box=box: padded_mask(clean_mask(np.asarray(pd_.leaf_mask(r, polys)) > 127), box)})
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    new = [r for r in t.new_rows()[0] if r["role"] == "train"]   # vivo never loaded
    assert all(r["role"] == "train" for r in new)
    print(f"{len(new)} round-2 photos: SAM masks", flush=True)
    area = []
    for r, png in zip(new, sam_masks(new)):
        m = np.asarray(Image.open(png)) > 127
        h, w = m.shape
        x0, y0, x1, y1 = (round(v) for v in (r["box"][0] * w, r["box"][1] * h, r["box"][2] * w, r["box"][3] * h))
        area.append(m[y0:y1, x0:x1].sum() / max(1, (x1 - x0) * (y1 - y0)))
        r["mask"] = lambda png=png, box=r["box"]: padded_mask(clean_mask(np.asarray(Image.open(png)) > 127), box)
    area = np.array(area)
    print(f"  leaf share of the box: median {np.median(area):.2f}; < 0.25 on {np.mean(area < 0.25):.1%}, "
          f"> 0.95 on {np.mean(area > 0.95):.1%} (likely failures)", flush=True)
    pub = public_leaves()
    comp = t.public_rows(None, manifest=t.PUBLIC / "manifest_composite.csv")

    def inputs(rows, masked):
        X = []
        for r in rows:
            im = Image.open(r["path"]).convert("RGB")
            X.append(masked_leaf_input(im, r["mask"]() if masked else None, r["box"], cp.MARGIN, pp.SIZE, cp.FILL))
        return pp.embed(np.stack(X).astype(np.float32))

    E = {"box": np.concatenate([inputs(new, False), inputs(comp, False)]),
         "mask": np.concatenate([inputs(new, True), inputs(pub, True)])}
    pubs = {"box": comp, "mask": pub}
    n = len(new)
    phone = np.array([r["phone"] for r in new])
    phones = sorted(set(phone))
    labels = {"real": None, "swap3": "swap3", "swap3_r4": "swap3_r4"}
    out = {"n_new": n, "n_public": {k: len(v) for k, v in pubs.items()}, "mask_area_median": float(np.median(area)),
           "mask_area_suspect": float(np.mean((area < 0.25) | (area > 0.95))), "results": {}}
    for inp in ("box", "mask"):
        Ei, P = E[inp], pubs[inp]
        y_pub = np.array([int(r["class"] == "robusta") for r in P])
        p_pub = pp.clf().fit(Ei[n:], y_pub).predict(Ei[:n])   # "public only": the same model for every split
        for lname, hyp in labels.items():
            y = np.array([int(t.label_as(r, hyp) == "robusta") for r in new])
            fold = t.tree_folds([dict(r, **{"class": t.label_as(r, hyp)}) for r in new])
            f = np.array([fold[r["tree"]] for r in new])
            for arm in ("new only", "new + public", "public only"):
                sc = defaultdict(list)
                for k in range(3):
                    for h in phones:
                        te = (f == k) & (phone == h)
                        if not te.sum() or len(np.unique(y[te])) < 2:
                            continue
                        tr = (f != k) & (phone != h)
                        if arm == "public only":
                            pred = p_pub[te]
                        elif arm == "new only":
                            pred = pp.clf().fit(Ei[:n][tr], y[tr]).predict(Ei[:n][te])
                        else:
                            Xtr = np.concatenate([Ei[:n][tr], Ei[n:]])
                            pred = pp.clf().fit(Xtr, np.concatenate([y[tr], y_pub])).predict(Ei[:n][te])
                        sc[h].append((pp.bal_acc(pred, y[te]), float(pred.mean())))
                res = {"mean": float(np.mean([b for v in sc.values() for b, _ in v])),
                       "pred_robusta": float(np.mean([p for v in sc.values() for _, p in v])),
                       "per_phone": {h: float(np.mean([b for b, _ in v])) for h, v in sc.items()}}
                out["results"][f"{inp} | {arm} | {lname}"] = res
                print(f"{inp:<4} {arm:<13} [{lname:<8}] mean {res['mean']:.3f}  Robusta {res['pred_robusta']:.0%}  "
                      f"per phone {({h: round(v, 3) for h, v in res['per_phone'].items()})}", flush=True)
    R = out["results"]
    avg = lambda k: float(np.mean([R[f"{k} | {l}"]["mean"] for l in labels]))
    ref = max(avg("box | new only"), avg("box | new + public"))
    share = R["mask | public only | real"]["pred_robusta"]
    go = bool(avg("mask | new + public") >= ref + 0.03 and 0.2 <= share <= 0.8)
    out.update(averages={k: avg(k) for k in ("box | new only", "box | new + public", "box | public only",
                                              "mask | new only", "mask | new + public", "mask | public only")},
               masked_public_only_pred_robusta=share, go_to_review_and_training=go, total_seconds=round(time.time() - t0))
    print(f"averaged over label sets: {({k: round(v, 3) for k, v in out['averages'].items()})}")
    print(f"pre-declared: masked 'new + public' {avg('mask | new + public'):.3f} vs best box reference {ref:.3f} (+0.03 needed); "
          f"masked 'public only' predicts Robusta {share:.0%} (20-80% needed) -> "
          f"{'GO: mask review + full training' if go else 'STOP'}")
    json.dump(out, open(OUT / "probe.json", "w"), indent=1)


if __name__ == "__main__":
    main()
