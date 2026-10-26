"""K-001: four ways to stop the model using phone / day / tree fingerprints, plus how much per-tree voting helps.

All on the round-2 training-phone photos (vivo never loaded), R-001's splits (whole trees in 3 folds balanced by
variety x each phone held out), under every label set (real, swap3, swap3_r4). Frozen ImageNet ResNet-18 features of
the leaf crop (box + 8%, gray-world + CLAHE), as in every probe.

  ref     the logistic probe on the crop features (pp.clf) -- the reference.
  aug     "phone-like" augmentation: each training photo also seen as 4 copies with random blur (sigma 0-1.5),
          sharpening (unsharp amount 0-1.5), sensor noise (std 0-0.03) and JPEG re-compression (quality 30-95),
          applied to the crop BEFORE colour correction (as a phone's processing is). Test photos unchanged.
  mlp     a small network on the features (512 -> 128 -> 2, dropout 0.3, Adam 1e-3, 150 epochs, balanced classes):
          the control for the adversarial arms below.
  adv_pd  the same network trained adversarially (gradient reversal, weight ramped 0 -> 1) so its 128 features
          cannot predict the PHONE or the shooting DAY.
  adv_t   the same, but the features cannot predict WHICH TRAINING TREE a photo is from.
  adv_all phone + day + tree adversaries together.
  shape   leaf outline only (no colour, no light): from the SAM leaf masks (data_round2_masks, unreviewed;
          leaf_only_probe.py), length / width of the rotated box, solidity, perimeter / hull perimeter (edge
          waviness), circularity, extent, and centroid-distance Fourier magnitudes 1-15 (scale, rotation and
          start-point free); logistic probe.
  shape+  shape features appended to the crop features.
Networks: 3 seeds (0, 1, 2), mean reported.

Decided 2026-10-27, BEFORE running: an arm passes the probe if its mean over the three label sets is >= ref's + 0.03
AND it is not more than 0.02 below ref under any label set. Passing arms go on to full training (with the usual
+0.05 rule); a pass changes nothing in the paper's method until it also passes full training and the adviser agrees.

Voting (informational, no rule): with ref's per-photo predictions, each held-out tree on each held-out phone gets a
majority vote over k of its leaves (k = 1, 3, 5, all; 200 random draws), balanced accuracy over trees, pooled over
splits. Shows what deciding per tree would give; a per-tree pass bar would have to be agreed before the vivo test.

  python scripts/shortcut_probe.py    -> experiments/shortcut_probe/probe.json
"""
import io
import json
import sys
import time
from collections import defaultdict
from pathlib import Path

import cv2
import numpy as np
import torch
from PIL import Image, ImageFilter

sys.argv = sys.argv[:1] + ["dev"]   # train_round2 reads its mode from the command line
import crop_probe as cp
import preprocess_probe as pp
import train_round2 as t
from review_masks import clean_mask

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "shortcut_probe"
MASKS = HERE / "data_round2_masks"
SEEDS = (0, 1, 2)
N_AUG = 4
LABELS = {"real": None, "swap3": "swap3", "swap3_r4": "swap3_r4"}
NORM = pp.compose(pp.gray_world, pp.clahe)


def raw_crop(r):
    """The leaf crop before colour correction (float 0-1, 224 square, grey padding) and its leaf region."""
    return cp.leaf_crop(r["path"], r["box"])


def phone_like(x, region, rng):
    """Blur / sharpen / noise / JPEG on the leaf region of a raw crop, as a different phone's processing might."""
    ox, oy, w, h = region
    im = Image.fromarray((x[oy:oy + h, ox:ox + w] * 255).astype(np.uint8))
    if rng.random() < 0.5:
        im = im.filter(ImageFilter.GaussianBlur(rng.uniform(0, 1.5)))
    else:
        im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=int(rng.uniform(0, 150)), threshold=0))
    a = np.asarray(im, np.float32) / 255 + rng.normal(0, rng.uniform(0, 0.03), (h, w, 3))
    buf = io.BytesIO()
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(buf, "JPEG", quality=int(rng.integers(30, 96)))
    y = x.copy()
    y[oy:oy + h, ox:ox + w] = np.asarray(Image.open(buf).convert("RGB"), np.float32) / 255
    return y


def shape_features(r):
    m = clean_mask(np.asarray(Image.open(MASKS / (Path(r["file"]).stem + ".png"))) > 127).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    area, perim = cv2.contourArea(c), cv2.arcLength(c, True)
    hull = cv2.convexHull(c)
    (_, _), (bw, bh), _ = cv2.minAreaRect(c)
    pts = c[:, 0, :].astype(np.float64)
    d = np.linalg.norm(pts - pts.mean(0), axis=1)
    d = np.interp(np.linspace(0, len(d), 128, endpoint=False), np.arange(len(d)), d)
    f = np.abs(np.fft.rfft(d))
    return np.array([max(bw, bh) / max(1e-6, min(bw, bh)), area / max(1e-6, cv2.contourArea(hull)),
                     perim / max(1e-6, cv2.arcLength(hull, True)), 4 * np.pi * area / max(1e-6, perim ** 2),
                     area / max(1e-6, bw * bh), *(f[1:16] / max(1e-6, f[0]))])


class GradReverse(torch.autograd.Function):
    @staticmethod
    def forward(ctx, x, lam):
        ctx.lam = lam
        return x.view_as(x)

    @staticmethod
    def backward(ctx, g):
        return -ctx.lam * g, None


def train_net(X, y, groups, seed, epochs=150):
    """MLP on standardised features; `groups` = list of int label arrays for adversaries (empty = plain MLP)."""
    torch.manual_seed(seed)
    dev = pp.DEVICE
    Xt, yt = torch.tensor(X, dtype=torch.float32, device=dev), torch.tensor(y, device=dev)
    body = torch.nn.Sequential(torch.nn.Linear(X.shape[1], 128), torch.nn.ReLU(), torch.nn.Dropout(0.3)).to(dev)
    head = torch.nn.Linear(128, 2).to(dev)
    advs = [torch.nn.Sequential(torch.nn.Linear(128, 64), torch.nn.ReLU(), torch.nn.Linear(64, int(g.max()) + 1)).to(dev)
            for g in groups]
    gts = [torch.tensor(g, device=dev) for g in groups]
    params = list(body.parameters()) + list(head.parameters()) + [p for a in advs for p in a.parameters()]
    opt = torch.optim.Adam(params, lr=1e-3, weight_decay=1e-4)
    w = torch.tensor(len(y) / (2 * np.bincount(y, minlength=2).clip(1)), dtype=torch.float32, device=dev)
    for ep in range(epochs):
        body.train(); head.train()
        lam = 2 / (1 + np.exp(-10 * ep / epochs)) - 1
        opt.zero_grad()
        z = body(Xt)
        loss = torch.nn.functional.cross_entropy(head(z), yt, weight=w)
        for a, g in zip(advs, gts):
            loss = loss + torch.nn.functional.cross_entropy(a(GradReverse.apply(z, lam)), g)
        loss.backward()
        opt.step()
    body.eval(); head.eval()
    return lambda Xq: head(body(torch.tensor(Xq, dtype=torch.float32, device=dev))).argmax(1).cpu().numpy()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    new = [r for r in t.new_rows()[0] if r["role"] == "train"]   # vivo never loaded
    assert all(r["role"] == "train" for r in new)
    n = len(new)
    rng = np.random.default_rng(0)
    clean, aug_imgs = [], []
    for r in new:
        x, reg = raw_crop(r)
        clean.append(cp.leaf_only(NORM, reg)(x))
        aug_imgs += [cp.leaf_only(NORM, reg)(phone_like(x, reg, rng)) for _ in range(N_AUG)]
    E = pp.embed(np.stack(clean).astype(np.float32))
    E_aug = pp.embed(np.stack(aug_imgs).astype(np.float32)).reshape(n, N_AUG, -1)
    S = np.stack([shape_features(r) for r in new])
    print(f"{n} photos; features {E.shape[1]}, augmented copies {N_AUG}, shape features {S.shape[1]} "
          f"({time.time() - t0:.0f}s)", flush=True)

    phone = np.array([r["phone"] for r in new])
    phones = sorted(set(phone))
    day = np.array([r["date"] for r in new])
    tree = np.array([r["tree"] for r in new])
    enc = lambda a: np.unique(a, return_inverse=True)[1]
    scaler = lambda A, tr: (A - A[tr].mean(0)) / (A[tr].std(0) + 1e-6)

    out = {"n": n, "results": {}, "voting": {}}
    for lname, hyp in LABELS.items():
        y = np.array([int(t.label_as(r, hyp) == "robusta") for r in new])
        fold = t.tree_folds([dict(r, **{"class": t.label_as(r, hyp)}) for r in new])
        f = np.array([fold[r["tree"]] for r in new])
        splits = [(k, h, (f == k) & (phone == h), (f != k) & (phone != h)) for k in range(3) for h in phones]
        splits = [s for s in splits if s[2].sum() and len(np.unique(y[s[2]])) == 2]
        sc = defaultdict(list)
        ref_pred = {}
        for k, h, te, tr in splits:
            p = pp.clf().fit(E[tr], y[tr]).predict(E[te])
            sc["ref"].append(pp.bal_acc(p, y[te]))
            ref_pred[(k, h)] = p
            Xa = np.concatenate([E[tr], E_aug[tr].reshape(-1, E.shape[1])])
            ya = np.concatenate([y[tr], np.repeat(y[tr], N_AUG)])
            sc["aug"].append(pp.bal_acc(pp.clf().fit(Xa, ya).predict(E[te]), y[te]))
            sc["shape"].append(pp.bal_acc(pp.clf().fit(S[tr], y[tr]).predict(S[te]), y[te]))
            ES = np.concatenate([E, S], 1)
            sc["shape+"].append(pp.bal_acc(pp.clf().fit(ES[tr], y[tr]).predict(ES[te]), y[te]))
            Z = scaler(E, tr)
            adv = {"mlp": [], "adv_pd": [enc(phone[tr]), enc(day[tr])], "adv_t": [enc(tree[tr])],
                   "adv_all": [enc(phone[tr]), enc(day[tr]), enc(tree[tr])]}
            for arm, groups in adv.items():
                sc[arm].append(float(np.mean([pp.bal_acc(train_net(Z[tr], y[tr], groups, s)(Z[te]), y[te]) for s in SEEDS])))
        for arm, v in sc.items():
            out["results"][f"{arm} | {lname}"] = float(np.mean(v))
        print(f"[{lname:<8}] " + "  ".join(f"{a} {np.mean(v):.3f}" for a, v in sc.items()), flush=True)

        # voting: per held-out tree on the held-out phone, majority over k leaves
        vrng = np.random.default_rng(1)
        for kk in (1, 3, 5, None):
            hits = {0: [], 1: []}
            for k, h, te, _ in splits:
                p = ref_pred[(k, h)]
                idx = np.where(te)[0]
                for tr_name in np.unique(tree[idx]):
                    sel = np.where(tree[idx] == tr_name)[0]
                    truth = y[idx][sel[0]]
                    if kk is None:
                        hits[truth].append(float(np.round(p[sel].mean() + 1e-9) == truth))
                    else:
                        draws = [p[vrng.choice(sel, min(kk, len(sel)), replace=False)] for _ in range(200)]
                        hits[truth].append(float(np.mean([(np.mean(d) > 0.5) == truth if kk > 1 else d[0] == truth for d in draws])))
            out["voting"][f"{kk or 'all'} leaves | {lname}"] = float((np.mean(hits[0]) + np.mean(hits[1])) / 2)
        print(f"           voting (balanced, per tree): " + "  ".join(
            f"{k.split(' |')[0]} {v:.3f}" for k, v in out["voting"].items() if k.endswith(lname)), flush=True)

    R = out["results"]
    arms = sorted({k.split(" | ")[0] for k in R} - {"ref"})
    avg = {a: float(np.mean([R[f"{a} | {l}"] for l in LABELS])) for a in arms + ["ref"]}
    passed = {a: bool(avg[a] >= avg["ref"] + 0.03 and all(R[f"{a} | {l}"] >= R[f"ref | {l}"] - 0.02 for l in LABELS))
              for a in arms}
    out.update(averages=avg, passed=passed, total_seconds=round(time.time() - t0))
    print(f"averaged over label sets: {({a: round(v, 3) for a, v in avg.items()})}")
    print(f"pre-declared (+0.03 average, no label set < ref - 0.02): {passed}")
    json.dump(out, open(OUT / "probe.json", "w"), indent=1)


if __name__ == "__main__":
    main()
