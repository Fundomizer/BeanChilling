"""Shortcut/bias audit for the on-site leaf photos in data_field_days/
(built by prepare_field_days.py).

Question: is a Arabica-vs-Robusta classifier trained on these photos reading
the *leaf*, or something that merely correlates with the label -- the phone,
the framing, the surroundings? From Day 2 onward no phone shot both varieties
(see manifest.csv), so an ordinary random split cannot tell the two apart. The
audit therefore compares that ordinary number against numbers from splits that
withhold whole phones, and probes *where in the image* the signal lives.

Everything uses the same model family as train_field.py (ImageNet ResNet-18,
linear head) so the answer applies to the deployed pipeline. Features are
computed once per image variant, which is what makes hundreds of permutation
runs cheap.

Decided BEFORE running, so the results can't be argued into a pass afterwards.
"Model reads the leaf" is only claimed if ALL hold for the headline config:
  1. Leave-one-phone-out balanced accuracy has a 95% bootstrap lower bound > 0.55.
  2. A label-permutation test (200 shuffles) gives p < 0.01 for that accuracy.
  3. On Day 1 (one phone, both classes -- the only clean data) the leaf zone
     alone beats the surroundings alone by >= 0.10 balanced accuracy.
Failing any of these means "not demonstrated", not "proven biased".
Caveat: image-level bootstrap ignores that photos from one phone/day are
correlated, so the intervals are optimistic. ~360 images also means only large
effects are detectable.

Usage: python scripts/audit_bias.py [data_dir_name]      (default data_field_days)
"""
import copy
import csv
import io
import sys
import warnings
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageFilter
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import RepeatedStratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from torch import nn
from torchvision import models, transforms

warnings.filterwarnings("ignore")
torch.manual_seed(0)

HERE = Path(__file__).resolve().parent.parent
ROOT = HERE / (sys.argv[1] if len(sys.argv) > 1 else "data_field_days")
SIZE = 224
FILL = (124, 116, 104)  # ImageNet mean colour, used to blank masked regions
MEAN = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
STD = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)

rows = list(csv.DictReader(open(ROOT / "manifest.csv", encoding="utf-8")))
paths = [ROOT / f"day{r['day']}" / r["class"] / r["file"] for r in rows]
y = np.array([int(r["class"] == "robusta") for r in rows])
day = np.array([int(r["day"]) for r in rows])
# vivo V40 and V2032 are the same brand/pipeline and V2032 only has 7 photos.
groups = np.array(["vivo" if "vivo" in r["camera"] else r["camera"] for r in rows])
GROUP_NAMES = sorted(set(groups))

net = models.resnet18(weights=models.ResNet18_Weights.DEFAULT).eval()


def to_layer3(x):
    x = net.maxpool(net.relu(net.bn1(net.conv1(x))))
    return net.layer3(net.layer2(net.layer1(x)))


def prep(arr):
    return (torch.from_numpy(arr).permute(0, 3, 1, 2).float() / 255 - MEAN) / STD


@torch.no_grad()
def layer3_maps(arr):
    return torch.cat([to_layer3(prep(arr[i:i + 32])) for i in range(0, len(arr), 32)])


@torch.no_grad()
def embed(arr):
    out = []
    for i in range(0, len(arr), 32):
        out.append(net.layer4(to_layer3(prep(arr[i:i + 32]))).mean((2, 3)).numpy())
    return np.concatenate(out)


def square(im, frac=1.0):
    s = int(min(im.size) * frac)
    left, top = (im.width - s) // 2, (im.height - s) // 2
    return im.crop((left, top, left + s, top + s)).resize((SIZE, SIZE), Image.LANCZOS)


def zone_mask():
    """True inside the leaf zone: a tall central ellipse (the leaf is portrait)."""
    yy, xx = np.mgrid[0:SIZE, 0:SIZE] / (SIZE - 1)
    return ((xx - 0.5) / 0.30) ** 2 + ((yy - 0.5) / 0.48) ** 2 <= 1


def load_variant(tight=1.0, gray=False, keep=None):
    """keep: None, 'leaf' (blank the surroundings) or 'surround' (blank the leaf zone)."""
    m = zone_mask()
    imgs = []
    for p in paths:
        im = square(Image.open(p).convert("RGB"), tight)
        if gray:
            im = im.convert("L").convert("RGB")
        a = np.asarray(im).copy()
        if keep == "leaf":
            a[~m] = FILL
        elif keep == "surround":
            a[m] = FILL
        imgs.append(a)
    return np.stack(imgs)


def augmented_copies(k=6, seed=0):
    """Random phone-like degradations: crop, flip, colour, resolution, blur, noise, JPEG."""
    rng = np.random.default_rng(seed)
    jitter = transforms.ColorJitter(0.4, 0.4, 0.4, 0.05)
    out = []
    for _ in range(k):
        batch = []
        for p in paths:
            im = Image.open(p).convert("RGB")
            s = np.sqrt(rng.uniform(0.6, 1.0))
            im = square(im, s)
            if rng.random() < 0.5:
                im = im.transpose(Image.FLIP_LEFT_RIGHT)
            im = jitter(im)
            low = int(rng.uniform(96, SIZE))
            im = im.resize((low, low), Image.BILINEAR).resize((SIZE, SIZE), Image.BILINEAR)
            if rng.random() < 0.7:
                im = im.filter(ImageFilter.GaussianBlur(rng.uniform(0.3, 2.0)))
            a = np.asarray(im, np.float32) + rng.normal(0, rng.uniform(0, 10), (SIZE, SIZE, 3))
            im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
            buf = io.BytesIO()
            im.save(buf, "JPEG", quality=int(rng.integers(30, 96)))
            batch.append(np.asarray(Image.open(io.BytesIO(buf.getvalue())).convert("RGB")))
        out.append(np.stack(batch))
    return out


def make_clf():
    return make_pipeline(StandardScaler(), LogisticRegression(max_iter=3000, C=0.1, class_weight="balanced"))


def bal(pred, target):
    return np.mean([(pred[target == k] == k).mean() for k in (0, 1)])


def boot_ci(pred, target, n=1000, seed=0):
    rng = np.random.default_rng(seed)
    i0, i1 = np.where(target == 0)[0], np.where(target == 1)[0]
    vals = [0.5 * ((pred[rng.choice(i0, len(i0))] == 0).mean() + (pred[rng.choice(i1, len(i1))] == 1).mean())
            for _ in range(n)]
    return np.percentile(vals, [2.5, 97.5])


def logo_predict(X, target, aug=None):
    """Train on every phone group but one, predict the held-out one. Pooled predictions."""
    pred = np.empty(len(target), int)
    for g in GROUP_NAMES:
        te, tr = groups == g, groups != g
        Xtr, ytr = X[tr], target[tr]
        if aug is not None:
            Xtr = np.concatenate([Xtr] + [a[tr] for a in aug])
            ytr = np.concatenate([ytr] * (1 + len(aug)))
        pred[te] = make_clf().fit(Xtr, ytr).predict(X[te])
    return pred


def repeated_cv(X, target, mask, repeats=10, seed=42):
    idx = np.where(mask)[0]
    accs = []
    for tr, te in RepeatedStratifiedKFold(n_splits=5, n_repeats=repeats, random_state=seed).split(idx, target[idx]):
        p = make_clf().fit(X[idx[tr]], target[idx[tr]]).predict(X[idx[te]])
        accs.append(bal(p, target[idx[te]]))
    return float(np.mean(accs))


def day1_to_rest(X, aug=None):
    tr, te = day == 1, day > 1
    Xtr, ytr = X[tr], y[tr]
    if aug is not None:
        Xtr = np.concatenate([Xtr] + [a[tr] for a in aug])
        ytr = np.concatenate([ytr] * (1 + len(aug)))
    p = make_clf().fit(Xtr, ytr).predict(X[te])
    return bal(p, y[te])


def permutation_p(fn, observed, n=200, seed=1):
    rng = np.random.default_rng(seed)
    hits = sum(fn(rng.permutation(y)) >= observed for _ in range(n))
    return (hits + 1) / (n + 1)


def finetune_layer4(F3, train_idx, epochs=12, seed=0):
    """Unfreeze layer4 + head (more capacity than the deployed frozen-backbone setup)."""
    g = torch.Generator().manual_seed(seed)
    head = nn.Sequential(copy.deepcopy(net.layer4), nn.AdaptiveAvgPool2d(1), nn.Flatten(), nn.Linear(512, 2))
    opt = torch.optim.AdamW(head.parameters(), lr=1e-4, weight_decay=1e-2)
    ytr = torch.from_numpy(y[train_idx])
    w = torch.tensor([1.0 / (ytr == k).sum() for k in (0, 1)])
    w = w / w.sum() * 2
    loss_fn = nn.CrossEntropyLoss(weight=w)
    for _ in range(epochs):
        head.train()
        order = torch.randperm(len(train_idx), generator=g)
        for i in range(0, len(order), 32):
            b = order[i:i + 32]
            x = F3[train_idx[b.numpy()]]
            if torch.rand(1, generator=g) < 0.5:
                x = x.flip(3)
            opt.zero_grad()
            loss_fn(head(x), ytr[b]).backward()
            opt.step()
    return head.eval()


@torch.no_grad()
def head_predict(head, F3, idx):
    return head(F3[idx]).argmax(1).numpy()


def report(name, X, aug=None, full=True):
    pred = logo_predict(X, y, aug)
    lo, hi = boot_ci(pred, y)
    rand = repeated_cv(X, y, np.ones(len(y), bool), repeats=3) if full else float("nan")
    d1 = repeated_cv(X, y, day == 1) if full else float("nan")
    print(f"{name:<44}{rand:>9.3f}{d1:>9.3f}   {bal(pred, y):.3f} [{lo:.2f},{hi:.2f}]{day1_to_rest(X, aug):>10.3f}{pred.mean():>9.2f}", flush=True)
    return pred


def main():
    print(f"{len(y)} images | phone groups: " + ", ".join(f"{g} ({(groups == g).sum()})" for g in GROUP_NAMES))
    print("Balanced accuracy unless stated (0.50 = chance). 'random CV' mixes phones; 'leave-phone-out' withholds a whole phone group.\n")

    base = load_variant()
    E = embed(base)

    print(f"{'config':<44}{'randomCV':>9}{'Day1 CV':>9}   {'leave-phone-out [95% CI]':<20}{'D1->D2+3':>10}{'pred=Rob':>9}")
    pred = report("A  baseline (square crop, frozen ResNet-18)", E)
    obs = bal(pred, y)
    p_val = permutation_p(lambda yp: bal(logo_predict(E, yp), yp), obs)
    lo, _ = boot_ci(pred, y)

    print("\n-- per held-out phone group (baseline): accuracy on that group's photos --")
    for g in GROUP_NAMES:
        m = groups == g
        cls = "/".join(sorted({"arabica" if v == 0 else "robusta" for v in y[m]}))
        print(f"  {g:<26}{(pred[m] == y[m]).mean():.3f}   n={m.sum():<4}({cls})")

    print("\n-- pixel-level fixes --")
    report("B1 grayscale", embed(load_variant(gray=True)))
    report("B2 tight 70% crop", embed(load_variant(tight=0.7)))
    report("B3 tight 70% crop + grayscale", embed(load_variant(tight=0.7, gray=True)))

    print("\n-- where does the signal live? (blank one region) --")
    E_leaf = embed(load_variant(keep="leaf"))
    E_surr = embed(load_variant(keep="surround"))
    print(f"{'config':<44}{'randomCV':>9}{'Day1 CV':>9}   {'leave-phone-out [95% CI]':<20}{'D1->D2+3':>10}{'pred=Rob':>9}")
    report("C1 leaf zone only", E_leaf)
    report("C2 surroundings only (leaf blanked)", E_surr)
    d1_leaf, d1_surr = repeated_cv(E_leaf, y, day == 1), repeated_cv(E_surr, y, day == 1)

    print("\n-- training-time fixes --")
    aug = [embed(a) for a in augmented_copies()]
    report("D1 head trained on degraded copies (x6)", E, aug=aug)

    F3 = layer3_maps(base)
    pred_ft = np.empty(len(y), int)
    for g in GROUP_NAMES:
        tr = np.where(groups != g)[0]
        pred_ft[groups == g] = head_predict(finetune_layer4(F3, tr), F3, np.where(groups == g)[0])
    lo_f, hi_f = boot_ci(pred_ft, y)
    d1 = np.where(day == 1)[0]
    d1_rest = bal(head_predict(finetune_layer4(F3, d1), F3, np.where(day > 1)[0]), y[day > 1])
    print(f"{'D2 unfreeze layer4 (more capacity)':<44}{'-':>9}{'-':>9}   {bal(pred_ft, y):.3f} [{lo_f:.2f},{hi_f:.2f}]{d1_rest:>10.3f}{pred_ft.mean():>9.2f}")

    print("\n-- how much does more data help on the clean set? (Day 1 only, 10 test photos/class) --")
    rng = np.random.default_rng(0)
    i0, i1 = np.where((day == 1) & (y == 0))[0], np.where((day == 1) & (y == 1))[0]
    for n in (10, 20, 30, 40):
        accs = []
        for _ in range(60):
            a, b = rng.permutation(i0), rng.permutation(i1)
            tr, te = np.concatenate([a[:n], b[:n]]), np.concatenate([a[-10:], b[-10:]])
            accs.append(bal(make_clf().fit(E[tr], y[tr]).predict(E[te]), y[te]))
        print(f"  {n:>2} training photos per class: {np.mean(accs):.3f}")

    print("\n=== pre-declared criteria (headline = baseline A) ===")
    print(f"1. leave-phone-out lower 95% bound {lo:.3f} > 0.55 ..... {'PASS' if lo > 0.55 else 'FAIL'}")
    print(f"2. permutation p = {p_val:.4f} < 0.01 ................. {'PASS' if p_val < 0.01 else 'FAIL'}")
    print(f"3. Day 1: leaf zone {d1_leaf:.3f} vs surroundings {d1_surr:.3f} (need leaf >= surroundings + 0.10) "
          f"..... {'PASS' if d1_leaf - d1_surr >= 0.10 else 'FAIL'}")


if __name__ == "__main__":
    main()
