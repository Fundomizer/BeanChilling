"""Checks that the backend's leaf-crop classifier (backend/app/services/coffee_variety_service.py)
feeds the model what training fed it, and how its leaf detector compares with the hand boxes.

  python scripts/check_backend_pipeline.py [path to the backend service file] [checkpoint]

Defaults: this repo's backend service, coffee_classifier_round2_final.pt, models/leaf_detector.onnx.
1. Same photo + same (hand) box: backend input tensor vs training's evaluation tensor (max difference).
2. Backend detector box vs the hand box (IoU), and leaf found / not found.
3. Full backend classify_leaf vs training's prediction with the hand box: same variety? balanced accuracy of each.
On round-2 photos (seen in training) and the old vivo photos (a phone never used in training).
Writes experiments/final_model/backend_check.json.
"""
import importlib.util
import io
import json
import shutil
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image

import train_crop_lopo as tcl
import train_round2 as tr2

HERE = Path(__file__).resolve().parent.parent
SERVICE = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent / "backend" / "app" / "services" / "coffee_variety_service.py"
CKPT = Path(sys.argv[2]) if len(sys.argv) > 2 else HERE / "coffee_classifier_round2_final.pt"


def load_service():
    tmp = Path(tempfile.mkdtemp())
    shutil.copy(CKPT, tmp / "coffee_classifier.pt")
    shutil.copy(HERE / "models" / "leaf_detector.onnx", tmp / "leaf_detector.onnx")
    spec = importlib.util.spec_from_file_location("svc", SERVICE)
    svc = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(svc)
    svc.MODEL_PATH = tmp / "coffee_classifier.pt"
    svc._load()
    return svc


def iou(a, b):
    ix = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    return inter / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter + 1e-9)


def main():
    svc = load_service()
    new, _ = tr2.new_rows()
    new = [r for r in new if r["role"] == "train"]
    rng = np.random.default_rng(0)
    sample = [new[i] for i in rng.choice(len(new), 120, replace=False)]
    res = {}
    # classify_leaf runs on CPU; the training-path prediction uses the same weights on the GPU,
    # so move them back to the CPU between the two (the service expects CPU tensors).
    for name, rows in (("round2 sample (seen in training)", sample), ("old vivo (phone never in training)", tr2.old_rows(vivo=True))):
        svc._model.to(tcl.DEVICE)
        imgs = tcl.load_cache(rows)
        p_train, y = tcl.predict_proba(svc._model, imgs, rows, np.arange(len(rows)), tr2.RECIPE, 0)
        svc._model.to("cpu")
        res[name] = check_cpu(svc, rows, imgs, p_train[:, 1].numpy(), y, name)
    json.dump(res, open(HERE / "experiments" / "final_model" / "backend_check.json", "w"), indent=1)


def check_cpu(svc, rows, imgs, p_train, y, name):
    ds = tcl.Leaves(imgs, rows, range(len(rows)), "crop", False, 0)
    diffs, ious, found, p_back, secs = [], [], [], [], []
    for i, r in enumerate(rows):
        raw = Path(r["path"]).read_bytes()
        full = Image.open(io.BytesIO(raw)).convert("RGB")
        diffs.append(float((ds[i][0] - svc._leaf_crop_tensor(full, r["box"])).abs().max()))
        box, _ = svc._find_leaf(full)
        found.append(box is not None)
        ious.append(iou(box, r["box"]) if box else 0.0)
        t0 = time.time()
        res = svc.classify_leaf(raw)
        secs.append(time.time() - t0)
        p_back.append(res["confidence"] if res["variety"] == "robusta" else 1 - res["confidence"])
    p_back = np.array(p_back)
    out = {"n": len(rows),
           "tensor_max_diff": {"max": max(diffs), "median": float(np.median(diffs))},
           "detector_iou_vs_hand": {"median": float(np.median(ious)), "share_ge_0.7": float(np.mean(np.array(ious) >= 0.7)),
                                    "leaf_found": float(np.mean(found))},
           "same_variety_backend_vs_training": float(np.mean((p_back > 0.5) == (p_train > 0.5))),
           "bacc_training_hand_box": tr2.balanced_acc(p_train > 0.5, y),
           "bacc_backend_detector": tr2.balanced_acc(p_back > 0.5, y),
           "training_pred_robusta": float((p_train > 0.5).mean()),
           "backend_pred_robusta": float((p_back > 0.5).mean()),
           "backend_seconds_per_photo_cpu": float(np.median(secs))}
    print(name, json.dumps(out, indent=1))
    return out


if __name__ == "__main__":
    main()
