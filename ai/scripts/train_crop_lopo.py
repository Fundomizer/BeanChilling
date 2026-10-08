"""Real ResNet-18 training (not a frozen-feature probe) on full photos vs leaf
crops, scored by leave-one-phone-out balanced accuracy.

Configurations -- one variable changes between neighbours:
  A  full photo, head only        the deployed recipe (train_field_balanced.py transforms,
                                  Adam lr 1e-3, 15 epochs, frozen backbone)
  B  leaf crop, head only         same training as A; input = hand-drawn leaf box
                                  (jittered while training) + gray-world + CLAHE on the leaf
  C  leaf crop, layer4 + head     same input as B; layer4 also trained (AdamW,
                                  layer4 lr 1e-4, head 1e-3, cosine, 12 epochs)

Data: data_field_days, phones iPhone XR / 12 mini / 15 only (vivo = final held-out
test set, untouched; iPhone 16 Pro Max has no Robusta). Photos excluded as out of
focus or unusable are dropped. Each fold trains on two phones and tests on the third;
3 seeds per configuration. Frozen layers keep their ImageNet batch-norm statistics
(eval mode) in every configuration.

Decided BEFORE running. A configuration "beats" its neighbour only if BOTH hold:
  1. mean LOPO balanced accuracy (over 3 seeds) is >= 0.05 higher, and
  2. its worst seed-mean is above the neighbour's best seed-mean.
Sanity (from the original Phase 0 plan): trainable parameter count, images/sec,
per-epoch training loss, and a 32-image overfit test (must reach >= 95% train accuracy).

Usage: python scripts/train_crop_lopo.py [T-001|T-002|F-001|T-003|T-004|T-005|T-006|T-007|T-008]   (writes experiments/<folder>/, see EXPERIMENTS)
"""
import json
import sys
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from torch import nn
from torch.utils.data import DataLoader, Dataset, WeightedRandomSampler
from torchvision import models, transforms
from torchvision.transforms import functional as TF

import crop_probe as cp
from leaf_mask import masked_leaf_input, padded_mask_for, verdict
from align_leaves import aligned_input
import align_probe
import preprocess_probe as pp

HERE = Path(__file__).resolve().parent.parent
PHONES = ("XR", "12mini", "15")
SEEDS = (0, 1, 2)
CACHE_SHORT = 512
NORM = transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
torch.set_num_threads(max(1, torch.get_num_threads()))
# GPU when available. GPU and CPU results are not bit-identical, so each experiment
# re-runs its reference setup on the same device rather than reusing older numbers.
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")


# ---------------------------------------------------------------- data

def load_cache(rows):
    imgs = []
    for r in rows:
        im = Image.open(r["path"]).convert("RGB")
        s = CACHE_SHORT / min(im.size)
        imgs.append(im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS))
    return imgs


def crop_leaf(im, box, margin, shift=(0.0, 0.0), size=None):
    """Box + margin (fraction of the box's longer side), optional shift; grey-padded square (224 unless size given).
    Returns float32 HxWx3 in [0,1] and the leaf region (ox, oy, w, h)."""
    W, H = im.size
    x0, y0, x1, y1 = box[0] * W, box[1] * H, box[2] * W, box[3] * H
    bw, bh = x1 - x0, y1 - y0
    dx, dy = shift[0] * bw, shift[1] * bh
    m = margin * max(bw, bh)
    x0, x1 = max(0, x0 - m + dx), min(W, x1 + m + dx)
    y0, y1 = max(0, y0 - m + dy), min(H, y1 + m + dy)
    c = im.crop((round(x0), round(y0), round(x1), round(y1)))
    s = (size or pp.SIZE) / max(c.size)
    c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.BILINEAR)
    return c


def letterbox(c, size=None):
    size = size or pp.SIZE
    out = np.empty((size, size, 3), np.float32)
    out[:] = cp.FILL
    ox, oy = (size - c.width) // 2, (size - c.height) // 2
    out[oy:oy + c.height, ox:ox + c.width] = np.asarray(c, np.float32) / 255
    return out, (ox, oy, c.width, c.height)


# Lighting/colour normalisation applied to the leaf crop (never to the grey padding).
NORMS = {
    "gw_clahe": pp.compose(pp.gray_world, pp.clahe),
    "retinex": pp.retinex,
    "retinex_gray": pp.compose(pp.retinex, pp.grayscale),
}
FULL_TRAIN = transforms.Compose([transforms.RandomResizedCrop(224, scale=(0.8, 1.0)), transforms.RandomHorizontalFlip(),
                                 transforms.ColorJitter(brightness=0.3, contrast=0.3, saturation=0.2)])
FULL_EVAL = transforms.Compose([transforms.Resize(256), transforms.CenterCrop(224)])
CROP_JITTER = transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.1)


class Leaves(Dataset):
    def __init__(self, imgs, rows, idx, mode, train, seed, norm="gw_clahe", masks=None, rotations=None,
                 size=None, geo_aug=False, view=None):
        self.imgs, self.rows, self.idx, self.mode, self.train = imgs, rows, list(idx), mode, train
        self.size = size or pp.SIZE
        self.geo_aug = geo_aug  # T-007: vertical flip + rotation while training
        self.view = view or (cp.MARGIN, False)  # T-005: evaluation view (margin, horizontal flip)
        self.norm = NORMS[norm]
        self.masks = masks  # per-photo padded masks (None = box crop) for the T-003 configs
        self.rotations = rotations  # per-photo tip-up rotation in degrees for the T-004 configs
        self.rng = np.random.default_rng(seed)

    def __len__(self):
        return len(self.idx)

    def __getitem__(self, k):
        i = self.idx[k]
        im, r = self.imgs[i], self.rows[i]
        y = int(r["class"] == "robusta")
        if self.mode == "full":
            x = (FULL_TRAIN if self.train else FULL_EVAL)(im)
            return NORM(transforms.functional.to_tensor(x)), y
        if self.rotations is not None:
            if self.train:
                a = aligned_input(im, r["box"], self.rotations[i], self.rng.uniform(0.04, 0.14), pp.SIZE, cp.FILL,
                                  shift=tuple(self.rng.uniform(-0.03, 0.03, 2)), flip=self.rng.random() < 0.5,
                                  jitter=CROP_JITTER)
            else:
                a = aligned_input(im, r["box"], self.rotations[i], cp.MARGIN, pp.SIZE, cp.FILL)
            return NORM(torch.from_numpy(np.ascontiguousarray(a)).permute(2, 0, 1)), y
        if self.masks is not None:
            if self.train:
                a = masked_leaf_input(im, self.masks[i], r["box"], self.rng.uniform(0.04, 0.14), pp.SIZE, cp.FILL,
                                      shift=tuple(self.rng.uniform(-0.03, 0.03, 2)), flip=self.rng.random() < 0.5,
                                      jitter=CROP_JITTER)
            else:
                a = masked_leaf_input(im, self.masks[i], r["box"], cp.MARGIN, pp.SIZE, cp.FILL)
            return NORM(torch.from_numpy(np.ascontiguousarray(a)).permute(2, 0, 1)), y
        if self.train:
            c = crop_leaf(im, r["box"], self.rng.uniform(0.04, 0.14), tuple(self.rng.uniform(-0.03, 0.03, 2)), self.size)
            if self.rng.random() < 0.5:
                c = c.transpose(Image.FLIP_LEFT_RIGHT)
            c = CROP_JITTER(c)
        else:
            c = crop_leaf(im, r["box"], self.view[0], size=self.size)
            if self.view[1]:
                c = c.transpose(Image.FLIP_LEFT_RIGHT)
        a, region = letterbox(c, self.size)
        a = cp.leaf_only(self.norm, region)(a)
        t = torch.from_numpy(np.ascontiguousarray(a)).permute(2, 0, 1)
        if self.train and self.geo_aug:
            # After normalisation, so the leaf's colour correction is unchanged; the square
            # is expanded before rotating so no tip or base is cut off, then shrunk back.
            if self.rng.random() < 0.5:
                t = t.flip(1)
            t = TF.rotate(t, float(self.rng.uniform(-30, 30)), interpolation=TF.InterpolationMode.BILINEAR,
                          expand=True, fill=cp.FILL.tolist())
            t = TF.resize(t, [self.size, self.size], antialias=True)
        return NORM(t), y


# ---------------------------------------------------------------- model

def build(mode_train):
    m = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
    for p in m.parameters():
        p.requires_grad = False
    m.fc = nn.Linear(512, 2)
    if mode_train == "layer4":
        for p in m.layer4.parameters():
            p.requires_grad = True
    return m.to(DEVICE)


def set_train(m, mode_train):
    """Train mode only on the trainable parts; frozen layers keep ImageNet BN statistics."""
    m.eval()
    m.fc.train()
    if mode_train == "layer4":
        m.layer4.train()


def optimizer(m, mode_train, steps):
    if mode_train == "head":
        return torch.optim.Adam(m.fc.parameters(), lr=1e-3), None
    opt = torch.optim.AdamW([{"params": m.layer4.parameters(), "lr": 1e-4},
                             {"params": m.fc.parameters(), "lr": 1e-3}], weight_decay=1e-2)
    return opt, torch.optim.lr_scheduler.CosineAnnealingLR(opt, steps)


def sampler(rows, idx, seed):
    y = np.array([int(rows[i]["class"] == "robusta") for i in idx])
    w = np.where(y == 1, 1 / y.sum(), 1 / (len(y) - y.sum()))
    return WeightedRandomSampler(w.tolist(), len(w), replacement=True, generator=torch.Generator().manual_seed(seed))


# T-005: the views averaged at test time, all inside what training already shows the model
# (margins 0.04-0.14, horizontal flip). Decided before running.
TTA_VIEWS = [(m, f) for m in (0.04, cp.MARGIN, 0.14) for f in (False, True)]


def fit(imgs, rows, tr, cfg, seed, masks=None, rotations=None):
    """Train one model on rows[tr]; returns (model, training info)."""
    torch.manual_seed(seed)
    m = build(cfg["train"])
    n_params = sum(p.numel() for p in m.parameters() if p.requires_grad)
    size = cfg.get("size")
    dl = DataLoader(Leaves(imgs, rows, tr, cfg["input"], True, seed, cfg.get("norm", "gw_clahe"), masks, rotations,
                           size, cfg.get("geo_aug", False)), batch_size=16, sampler=sampler(rows, tr, seed))
    opt, sched = optimizer(m, cfg["train"], cfg["epochs"] * len(dl))
    loss_fn = nn.CrossEntropyLoss()
    losses, seen, t = [], 0, time.time()
    for _ in range(cfg["epochs"]):
        set_train(m, cfg["train"])
        tot = 0.0
        for x, y in dl:
            opt.zero_grad()
            x, y = x.to(DEVICE), y.to(DEVICE)
            loss = loss_fn(m(x), y)
            loss.backward()
            opt.step()
            if sched:
                sched.step()
            tot += loss.item() * len(y)
            seen += len(y)
        losses.append(round(tot / len(tr), 4))
    train_s = time.time() - t
    m.eval()
    return m, {"losses": losses, "trainable_params": n_params, "device": str(DEVICE),
               "img_per_s": round(seen / train_s, 1), "train_seconds": round(train_s, 1)}


def predict_proba(m, imgs, rows, te, cfg, seed, masks=None, rotations=None, view=None):
    """Class probabilities for rows[te] (one view); returns (probabilities, labels)."""
    out, ys = [], []
    with torch.no_grad():
        for x, y in DataLoader(Leaves(imgs, rows, te, cfg["input"], False, seed, cfg.get("norm", "gw_clahe"), masks,
                                      rotations, cfg.get("size"), view=view), batch_size=32):
            out.append(m(x.to(DEVICE)).softmax(1).cpu())
            ys += y.tolist()
    return torch.cat(out), np.array(ys)


def train_eval(imgs, rows, tr, te, cfg, seed, log, masks=None, rotations=None, test_rows=None):
    """fit + score on rows[te]. test_rows: the same photos with different boxes for testing (T-008)."""
    m, info = fit(imgs, rows, tr, cfg, seed, masks, rotations)
    test_rows = test_rows or rows
    p, ys = predict_proba(m, imgs, test_rows, te, cfg, seed, masks, rotations)
    extra = {}
    if cfg.get("tta"):
        extra["bacc_single_view"] = pp.bal_acc(p.argmax(1).numpy(), ys)  # same model, one view: paired comparison
        p = torch.stack([predict_proba(m, imgs, test_rows, te, cfg, seed, masks, rotations, v)[0] for v in TTA_VIEWS]).mean(0)
    preds = p.argmax(1).numpy()
    log(f"      loss/epoch {info['losses'][0]:.3f} -> {info['losses'][-1]:.3f}  ({info['img_per_s']:.0f} img/s)")
    return {"bacc": pp.bal_acc(preds, ys), "pred_robusta": float(preds.mean()), **extra, **info}


def overfit_check(imgs, rows, log):
    """32 photos (16 per class), no augmentation, layer4 + head: should memorise them."""
    rng = np.random.default_rng(0)
    y = np.array([int(r["class"] == "robusta") for r in rows])
    idx = np.concatenate([rng.choice(np.where(y == k)[0], 16, replace=False) for k in (0, 1)])
    torch.manual_seed(0)
    m = build("layer4")
    ds = Leaves(imgs, rows, idx, "crop", False, 0)
    x = torch.stack([ds[k][0] for k in range(len(ds))]).to(DEVICE)
    t = torch.tensor([ds[k][1] for k in range(len(ds))]).to(DEVICE)
    opt = torch.optim.AdamW([{"params": m.layer4.parameters(), "lr": 1e-4}, {"params": m.fc.parameters(), "lr": 1e-3}])
    for step in range(60):
        set_train(m, "layer4")
        opt.zero_grad()
        loss = nn.functional.cross_entropy(m(x), t)
        loss.backward()
        opt.step()
    m.eval()
    with torch.no_grad():
        acc = float((m(x).argmax(1) == t).float().mean())
    log(f"overfit check (32 photos, 60 steps): train accuracy {acc:.3f}, final loss {loss.item():.4f} -> "
        f"{'OK' if acc >= 0.95 else 'FAILED -- investigate before trusting anything below'}")
    return {"train_acc": acc, "final_loss": float(loss.item())}


# Each experiment: its own results folder and configurations. A configuration
# is judged against `vs` (default: the one listed before it), by the rule in the
# module docstring.
EXPERIMENTS = {
    "T-001": ("train_crop", {
        "A full photo, head only": {"input": "full", "train": "head", "epochs": 15},
        "B leaf crop, head only": {"input": "crop", "train": "head", "epochs": 15},
        "C leaf crop, layer4 + head": {"input": "crop", "train": "layer4", "epochs": 12},
    }),
    # T-002: does Retinex (the strongest day-signal remover in crop_probe.py, day score
    # 0.33 vs 0.47) beat T-001's winner? B is re-run unchanged as the reference, which
    # also checks that T-001's numbers reproduce.
    "T-002": ("train_retinex", {
        "B leaf crop, gw+clahe (reference re-run)": {"input": "crop", "train": "head", "epochs": 15, "norm": "gw_clahe"},
        "D leaf crop, retinex": {"input": "crop", "train": "head", "epochs": 15, "norm": "retinex",
                                 "vs": "B leaf crop, gw+clahe (reference re-run)"},
        "E leaf crop, retinex+grayscale": {"input": "crop", "train": "head", "epochs": 15, "norm": "retinex_gray",
                                           "vs": "B leaf crop, gw+clahe (reference re-run)"},
    }),
}
# F-001: do the boxing flags matter? Flagged photos are removed from TRAINING only;
# each held-out phone is still tested on all its photos, so every variant faces the
# identical test. All on the GPU, so B is re-run there as the reference.
_REF = "B leaf crop, gw+clahe (GPU reference)"
_B = {"input": "crop", "train": "head", "epochs": 15, "norm": "gw_clahe"}
EXPERIMENTS["F-001"] = ("train_flags", {
    _REF: dict(_B),
    # Reported, NOT judged (decided before running): with iPhone 15 held out only 11
    # training photos remain (2 Arabica / 9 Robusta), too few to learn from.
    "F1 train without tip-cut photos": {**_B, "exclude_flags": ["tip_cut"], "vs": _REF, "judge": False},
    "F2 train without object-in-box photos": {**_B, "exclude_flags": ["object_in_box"], "vs": _REF},
    "F3 train without wet photos": {**_B, "exclude_flags": ["wet"], "vs": _REF},
})
# T-003: the reviewed padded leaf mask (mask_probe.py passed its gate). M1 keeps every
# photo (masked if its mask was accepted, box crop if rejected); M2 drops photos with a
# rejected mask from TRAINING only. Both judged against B re-run on the GPU.
EXPERIMENTS["T-003"] = ("train_mask", {
    _REF: dict(_B),
    "M1 padded mask (accepted) / box (rejected)": {**_B, "mask": True, "vs": _REF},
    "M2 padded mask, rejected masks left out of training": {**_B, "mask": True, "exclude_rejected": True, "vs": _REF},
})
# T-004: alignment (align_probe.py passed its gate). Every box crop rotated so the
# leaf's tip points up (long axis from the traced outline, tip end labelled by a person).
EXPERIMENTS["T-004"] = ("train_align", {
    _REF: dict(_B),
    "A1 aligned box crop (tip up)": {**_B, "align": True, "vs": _REF},
})
# T-005 to T-007: ideas from the literature review (L-001), each one change against B.
# T-005: test-time augmentation -- the prediction is the average over TTA_VIEWS. Each
# TTA run also records its own single-view score (bacc_single_view) for a paired look.
EXPERIMENTS["T-005"] = ("train_tta", {
    _REF: dict(_B),
    "T1 test-time augmentation (6 views)": {**_B, "tta": True, "vs": _REF},
})
# T-006: 320 px input instead of 224 (resolution_probe.py, C-004, passed its screen).
EXPERIMENTS["T-006"] = ("train_resolution", {
    _REF: dict(_B),
    "R1 320 px input": {**_B, "size": 320, "vs": _REF},
})
# T-007: Afifi et al.'s geometric augmentation: vertical flip + rotation within +/-30 deg,
# on top of the existing horizontal flip / margin / shift / colour jitter.
EXPERIMENTS["T-007"] = ("train_geoaug", {
    _REF: dict(_B),
    "V1 vertical flip + rotation +/-30 deg": {**_B, "geo_aug": True, "vs": _REF},
})
# T-008: can the app's automatic crop replace the hand-drawn one? Training uses hand
# boxes; each held-out phone is TESTED on boxes from the leaf detector that never saw
# that phone (leaf_detector.py, annotations/yolo_boxes_lopo.csv), as the app would crop.
# Decided BEFORE running, a different rule (no-worse, not better): Y1 passes if its mean
# is >= B's mean - 0.03.
EXPERIMENTS["T-008"] = ("train_yolo", {
    _REF: dict(_B),
    "Y1 test on detector boxes": {**_B, "test_boxes": "yolo", "vs": _REF, "rule": "no_worse"},
})
EXPERIMENT = sys.argv[1] if __name__ == "__main__" and len(sys.argv) > 1 else "T-001"  # importing: harmless default
OUT = HERE / "experiments" / EXPERIMENTS[EXPERIMENT][0]
CONFIGS = EXPERIMENTS[EXPERIMENT][1]


def yolo_rows(rows):
    """The same photos with each box replaced by the held-out-phone detector's box."""
    import csv
    det = {r["photo_key"]: r for r in csv.DictReader(open(HERE / "annotations" / "yolo_boxes_lopo.csv", encoding="utf-8"))}
    return [dict(r, box=tuple(float(det[r["photo_key"]][k]) for k in ("x0", "y0", "x1", "y1"))) for r in rows]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    logf = open(OUT / "log.txt", "a", encoding="utf-8")

    def log(s):
        print(s, flush=True)
        logf.write(s + "\n")
        logf.flush()

    t0 = time.time()
    rows, dropped = cp.attach_boxes(pp.load_rows())
    rows = [r for r in rows if r["phone"] in PHONES]
    log(f"{len(rows)} photos on {PHONES} (dropped {dict(dropped)}); device {DEVICE}; torch threads {torch.get_num_threads()}")
    imgs = load_cache(rows)
    log(f"cached in {time.time() - t0:.0f}s")
    phone = np.array([r["phone"] for r in rows])

    tips = align_probe.tip_rotations() if any(c.get("align") for c in CONFIGS.values()) else {}
    _masks = []

    def photo_masks():
        """Each cached photo's reviewed padded mask at the cache size (None where the mask
        was rejected: that photo stays a box crop)."""
        if not _masks:
            _masks.extend(padded_mask_for(r["photo_key"], r["box"], im.size) for im, r in zip(imgs, rows))
            log(f"masks loaded: {sum(m is not None for m in _masks)} of {len(rows)} photos masked")
        return _masks

    # Resume: runs already saved by an interrupted earlier invocation are kept, not repeated.
    prev = json.load(open(OUT / "results.json")) if (OUT / "results.json").exists() else {}
    out = {"overfit": prev.get("overfit") or overfit_check(imgs, rows, log), "runs": prev.get("runs", [])}
    done = {(r["config"], r["seed"], r["held_out"]) for r in out["runs"]}
    if done:
        log(f"resuming: {len(done)} runs already saved")
    for name, cfg in CONFIGS.items():
        log(f"\n== {name} ==")
        for seed in SEEDS:
            for held in PHONES:
                if (name, seed, held) in done:
                    continue
                tr, te = np.where(phone != held)[0], np.where(phone == held)[0]
                for flag in cfg.get("exclude_flags", []):
                    tr = np.array([i for i in tr if not rows[i][flag]])
                if cfg.get("exclude_rejected"):
                    tr = np.array([i for i in tr if verdict(rows[i]["photo_key"]) == "accept"])
                log(f"   seed {seed}, test {held} (train {len(tr)}, test {len(te)})")
                rotations = [tips[r["photo_key"]] for r in rows] if cfg.get("align") else None
                test_rows = yolo_rows(rows) if cfg.get("test_boxes") == "yolo" else None
                res = train_eval(imgs, rows, tr, te, cfg, seed, log, photo_masks() if cfg.get("mask") else None, rotations,
                                 test_rows)
                log(f"      balanced acc {res['bacc']:.3f}   predicted Robusta {res['pred_robusta']:.0%}")
                out["runs"].append({"config": name, "seed": seed, "held_out": held, **cfg, **res})
                json.dump(out, open(OUT / "results.json", "w"), indent=1)

    log("\n== summary (mean over 3 held-out phones, per seed) ==")
    summ = {}
    for name in CONFIGS:
        rs = [r for r in out["runs"] if r["config"] == name]
        seed_means = [np.mean([r["bacc"] for r in rs if r["seed"] == s]) for s in SEEDS]
        per_phone = {h: float(np.mean([r["bacc"] for r in rs if r["held_out"] == h])) for h in PHONES}
        summ[name] = {"mean": float(np.mean(seed_means)), "seed_means": [float(v) for v in seed_means], "per_phone": per_phone,
                      "pred_robusta": float(np.mean([r["pred_robusta"] for r in rs])),
                      "trainable_params": rs[0]["trainable_params"], "img_per_s": float(np.mean([r["img_per_s"] for r in rs]))}
        log(f"{name:<28} mean {summ[name]['mean']:.3f}  seeds {[round(v, 3) for v in seed_means]}  "
            f"per phone {({k: round(v, 3) for k, v in per_phone.items()})}  pred Robusta {summ[name]['pred_robusta']:.0%}  "
            f"params {summ[name]['trainable_params']:,}  {summ[name]['img_per_s']:.0f} img/s")
    names = list(CONFIGS)
    for prev_name, b in zip(names, names[1:]):
        a = CONFIGS[b].get("vs", prev_name)
        sa, sb = summ[a], summ[b]
        summ[b]["compared_to"] = a
        if not CONFIGS[b].get("judge", True):
            summ[b]["beats_previous"] = None
            log(f"{b[:2]} vs {a[:1]}: {sb['mean'] - sa['mean']:+.3f}  -> reported only, not judged (decided before running)")
            continue
        if CONFIGS[b].get("rule") == "no_worse":
            ok = sb["mean"] >= sa["mean"] - 0.03
            summ[b]["beats_previous"] = ok
            log(f"{b[:2]} vs {a[:1]}: {sb['mean'] - sa['mean']:+.3f}  -> {'NO WORSE (passes)' if ok else 'WORSE (fails)'} (pre-declared rule)")
            continue
        beats = (sb["mean"] - sa["mean"] >= 0.05) and (min(sb["seed_means"]) > max(sa["seed_means"]))
        summ[b]["beats_previous"] = beats
        log(f"{b[:2]} vs {a[:1]}: {sb['mean'] - sa['mean']:+.3f}  -> {'BEATS' if beats else 'does not beat'} (pre-declared rule)")
    out["summary"] = summ
    out["total_seconds"] = round(time.time() - t0)
    json.dump(out, open(OUT / "results.json", "w"), indent=1)
    log(f"\ndone in {out['total_seconds']}s")


if __name__ == "__main__":
    main()
