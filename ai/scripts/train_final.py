"""Final app model from the round-2 recipe, plus a like-for-like comparison with the
deployed September model. Does NOT touch the one-time vivo test (no vivo photo is
loaded for training; experiments/vivo_test/LOCK is not read or written).

  python scripts/train_final.py

1. Trains the final model the way `train_round2.py test` would (dev's choices: data =
   "new + old", flip/rotation not adopted; RECIPE, seed 0) on every training-phone photo
   with a box: round 2 (role "train") + the September photos of the old training phones.
   Saved as coffee_classifier_round2_final.pt in the backend's bundle format
   ("pipeline": "leaf_crop_v1"), read by backend/app/services/coffee_variety_service.py.
2. Scores the deployed September model (backend/app/ml_models/coffee_classifier.pt,
   whole photo) on exactly the dev test sets (tree fold x held-out phone) and averages
   them the way dev did, so its number sits next to dev's "new + old" mean. The
   September model never saw a round-2 photo, so every round-2 test set is unseen for it.
3. Informational only: both models on the old vivo photos (September sessions; the new
   model has likely seen those trees, so this is not a never-seen-trees result).
Writes experiments/final_model/results.json.
"""
import json
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from torchvision import models, transforms

import crop_probe as cp
import preprocess_probe as pp
import train_crop_lopo as tcl
import train_round2 as tr2

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "final_model"
SEPT = HERE.parent / "backend" / "app" / "ml_models" / "coffee_classifier.pt"
FINAL = HERE / "coffee_classifier_round2_final.pt"


def sept_predict(paths):
    c = torch.load(SEPT, map_location="cpu", weights_only=False)
    m = models.resnet18(weights=None)
    m.fc = torch.nn.Linear(512, len(c["class_names"]))
    m.load_state_dict(c["state_dict"])
    m.eval().to(tcl.DEVICE)
    s = c["image_size"]
    tf = transforms.Compose([transforms.Resize(int(s * 256 / 224)), transforms.CenterCrop(s), transforms.ToTensor(),
                             transforms.Normalize(c["normalize_mean"], c["normalize_std"])])
    out = []
    with torch.no_grad():
        for i in range(0, len(paths), 32):
            x = torch.stack([tf(Image.open(p).convert("RGB")) for p in paths[i:i + 32]]).to(tcl.DEVICE)
            out.append(m(x).softmax(1)[:, 1].cpu())   # class_names = [arabica, robusta]
    return torch.cat(out).numpy()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    dev = json.load(open(tr2.OUT / "dev_results.json"))
    assert dev["final_uses"] == "new + old" and not dev["final_geo_aug"], "dev's choices changed: re-read them"
    new, missing = tr2.new_rows()
    new = [r for r in new if r["role"] == "train"]
    old = tr2.old_rows()
    rows = new + old
    print(f"training rows: round 2 {len(new)} ({missing or 'all boxed'}), September {len(old)}")
    imgs = tcl.load_cache(rows)
    m, info = tcl.fit(imgs, rows, np.arange(len(rows)), tr2.RECIPE, 0)
    print(f"trained in {info['train_seconds']} s, loss {info['losses'][0]} -> {info['losses'][-1]}")

    res = {"n_train": len(rows), "n_round2": len(new), "n_september": len(old),
           "phones": sorted({r["phone"].lower() for r in rows}),
           "trees_round2": sorted({r["tree"] for r in new}),
           "per_class": {v: sum(r["class"] == v for r in rows) for v in ("arabica", "robusta")},
           "train_info": info, "dev_new_plus_old": dev["summary"]["new + old"]}

    # 2. September model on the dev test sets
    fold = tr2.tree_folds(new)
    p_sept = sept_predict([r["path"] for r in new])
    y = np.array([int(r["class"] == "robusta") for r in new])
    ph = np.array([r["phone"] for r in new])
    f = np.array([fold[r["tree"]] for r in new])
    per = []
    for k in range(3):
        for held in sorted(set(ph)):
            te = np.where((f == k) & (ph == held))[0]
            if len(te) and len(np.unique(y[te])) == 2:
                per.append({"fold": k, "held_out": held, "bacc": tr2.balanced_acc(p_sept[te] > 0.5, y[te])})
    res["september_on_dev_sets"] = {
        "mean": float(np.mean([r["bacc"] for r in per])),
        "per_phone": {h: float(np.mean([r["bacc"] for r in per if r["held_out"] == h])) for h in sorted(set(ph))},
        "pred_robusta": float((p_sept > 0.5).mean()), "all_round2_photos_bacc": tr2.balanced_acc(p_sept > 0.5, y),
        "sets": per}

    # 3. old vivo photos, informational
    vivo = tr2.old_rows(vivo=True)
    vimgs = tcl.load_cache(vivo)
    pv, yv = tcl.predict_proba(m, vimgs, vivo, np.arange(len(vivo)), tr2.RECIPE, 0)
    pv = pv[:, 1].numpy()
    ps = sept_predict([r["path"] for r in vivo])
    res["old_vivo_informational"] = {
        "n": len(vivo), "new_model_bacc": tr2.balanced_acc(pv > 0.5, yv), "new_model_pred_robusta": float((pv > 0.5).mean()),
        "september_bacc": tr2.balanced_acc(ps > 0.5, yv), "september_pred_robusta": float((ps > 0.5).mean())}
    print(json.dumps({k: v for k, v in res.items() if k not in ("train_info",)}, indent=1, default=str)[:3000])

    sm = res["september_on_dev_sets"]
    d = dev["summary"]["new + old"]
    notes = (
        "Round-2 model (2026-11-10): ResNet-18 (ImageNet), last layer trained, on a crop of the leaf found by a "
        "leaf detector, with gray-world + CLAHE colour correction. Trained on "
        f"{len(rows)} leaf photos: {len(new)} from 10 labelled SAMCIS trees (5 Arabica, 5 Robusta) on 4 phones "
        f"(Samsung Galaxy A36, Samsung Note 9, Xiaomi tablet, iPhone 15; 2026-10-09/10) + {len(old)} September photos "
        "(iPhone XR, 12 mini, 15). Tested on trees AND phones it had not seen: "
        f"{d['mean']:.0%} balanced accuracy (the previous model scored {sm['mean']:.0%} on the same tests). "
        "That is about chance: the farm has few labelled trees and some tree labels are still being checked. "
        "NOT validated. Treat every suggestion as a starting guess and always confirm the variety from the tree.")
    torch.save({"pipeline": "leaf_crop_v1", "state_dict": {k: v.cpu() for k, v in m.state_dict().items()},
                "class_names": ["arabica", "robusta"], "image_size": pp.SIZE,
                "normalize_mean": [0.485, 0.456, 0.406], "normalize_std": [0.229, 0.224, 0.225],
                "crop": {"source_short_side": tcl.CACHE_SHORT, "margin": cp.MARGIN, "fill": cp.FILL.tolist(),
                         "color": "gray_world+clahe", "clahe_clip": 2.0, "clahe_tiles": 8},
                "detector": {"file": "leaf_detector.onnx", "imgsz": 640, "min_conf": 0.25, "rotate_retry_below": 0.5},
                "validated": False, "dev_balanced_accuracy": d["mean"], "september_same_tests": sm["mean"],
                "notes": notes}, FINAL)
    res["saved"] = str(FINAL)
    res["total_seconds"] = round(time.time() - t0)
    json.dump(res, open(OUT / "results.json", "w"), indent=1, default=str)
    print(f"saved {FINAL} ({res['total_seconds']} s)")


if __name__ == "__main__":
    main()
