"""Which per-image preprocessing removes the phone/day "fingerprint" from the
on-site leaf photos without removing the leaf?

Each preprocessing variant is applied to every photo (same fixed settings for
every photo, whatever its phone, day or variety), the photo is embedded with a
frozen ImageNet ResNet-18 (the deployed architecture), and four logistic-
regression probes are run on the embeddings:

  session  Guess the capture session (phone + date) among photos of ONE
           variety. Phone and day can't be separated in this data (each phone
           shot each variety on one day), so this measures both together.
           Scored as "above chance": 0 = can't tell sessions apart, 1 = perfect.
  day      Guess the date among iPhone 12 mini Robusta photos (same phone, same
           variety, three dates). Pure day/lighting signal. Same 0..1 scale.
  leaf     Arabica vs Robusta on iPhone XR day 1 (the one same-session, both-
           variety set). Balanced accuracy, 0.5 = chance.
  lopo     Arabica vs Robusta, trained on two phones, tested on the third
           (iPhone XR / 12 mini / 15). Balanced accuracy. Reported, not judged:
           its training phones are still day-confounded.

vivo V40/V2032 photos are excluded from everything (final held-out test set),
and iPhone 16 Pro Max is used only by the session probe (it has no Robusta).

Decided BEFORE running. A variant counts as "promising" only if BOTH hold:
  1. session score <= baseline session score - 0.15
  2. leaf balanced accuracy >= baseline leaf - 0.05
Known weaknesses: the leaf set is 100 photos (Arabica shot 12:43-13:09,
Robusta 13:10-13:25, so a little within-session drift can leak in); logistic
regression on frozen features is a proxy for fine-tuning, not the same thing.

Usage: python scripts/preprocess_probe.py      (writes experiments/preprocess_probe/)
"""
import csv
import json
import re
import time
import warnings
from collections import Counter
from pathlib import Path

import cv2
import numpy as np
import torch
from PIL import Image
import pillow_heif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import RepeatedStratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from torchvision import models

warnings.filterwarnings("ignore")
pillow_heif.register_heif_opener()
torch.manual_seed(0)

HERE = Path(__file__).resolve().parent.parent
DATA = HERE / "data_field_days"
SOURCE_ROOT = Path(r"C:\Users\Admin\Downloads\Capstone Reference Thingy\Picture For Training")
OUT = HERE / "experiments" / "preprocess_probe"
SIZE = 224
DAY_DIR = re.compile(r"^day\s*(\d+)", re.IGNORECASE)
MEAN = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
STD = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)
PHONE_SHORT = {"Apple iPhone XR": "XR", "Apple iPhone 12 mini": "12mini",
               "Apple iPhone 15": "15", "Apple iPhone 16 Pro Max": "16ProMax"}


# ---------------------------------------------------------------- data

def capture_dates():
    """(class, day, source_file) -> 'MM-DD' from the original photo's EXIF."""
    out = {}
    for cls in ("arabica", "robusta"):
        for day_dir in (SOURCE_ROOT / cls.capitalize()).iterdir():
            m = DAY_DIR.match(day_dir.name)
            if not (day_dir.is_dir() and m):
                continue
            for p in day_dir.iterdir():
                ex = Image.open(p).getexif()
                t = ex.get_ifd(0x8769).get(36867) or ex.get(306) or ""
                out[(cls, int(m.group(1)), p.name)] = t[5:10].replace(":", "-")
    return out


def load_rows():
    dates = capture_dates()
    rows = []
    for r in csv.DictReader(open(DATA / "manifest.csv", encoding="utf-8")):
        if "vivo" in r["camera"]:
            continue
        r["phone"] = PHONE_SHORT[r["camera"]]
        r["date"] = dates[(r["class"], int(r["day"]), r["source_file"])]
        r["session"] = f'{r["phone"]} {r["date"]}'
        r["path"] = DATA / f'day{r["day"]}' / r["class"] / r["file"]
        rows.append(r)
    return rows


def square224(path):
    im = Image.open(path).convert("RGB")
    s = min(im.size)
    left, top = (im.width - s) // 2, (im.height - s) // 2
    im = im.crop((left, top, left + s, top + s)).resize((SIZE, SIZE), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


# ---------------------------------------------------------------- variants
# Every function: float32 HxWx3 in [0,1] -> same shape in [0,1].

def per_image_std(x):
    z = (x - x.mean((0, 1))) / (x.std((0, 1)) + 1e-6)
    return np.clip(0.45 + 0.22 * z, 0, 1)


def gray_world(x):
    m = x.mean((0, 1))
    return np.clip(x * (m.mean() / (m + 1e-6)), 0, 1)


def shades_of_gray(x, p=6):
    m = (x ** p).mean((0, 1)) ** (1 / p)
    return np.clip(x * (m.mean() / (m + 1e-6)), 0, 1)


def clahe(x):
    lab = cv2.cvtColor((x * 255).astype(np.uint8), cv2.COLOR_RGB2LAB)
    lab[..., 0] = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(lab[..., 0])
    return cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).astype(np.float32) / 255


def retinex(x, sigmas=(8, 32, 96)):
    """Multi-scale Retinex: log(image) - log(blurred image), averaged over scales."""
    x = x + 1 / 255
    r = np.mean([np.log(x) - np.log(cv2.GaussianBlur(x, (0, 0), s)) for s in sigmas], 0)
    lo, hi = np.percentile(r, (1, 99), axis=(0, 1))
    return np.clip((r - lo) / (hi - lo + 1e-6), 0, 1)


def grayscale(x):
    g = x @ np.array([0.299, 0.587, 0.114], np.float32)
    return np.repeat(g[..., None], 3, -1)


def chromaticity(x):
    return np.clip(x / (x.sum(-1, keepdims=True) + 1e-6) * 1.4, 0, 1)


class HistMatch:
    """Per-channel histogram matching to the pooled histogram of all included photos
    (label-free: the reference never sees which variety a photo is)."""

    def __init__(self, imgs):
        q = np.linspace(0, 1, 257)
        self.q = q
        self.ref = np.quantile(imgs.reshape(-1, 3)[::17], q, axis=0)  # subsample for speed

    def __call__(self, x):
        out = np.empty_like(x)
        for c in range(3):
            src_q = np.quantile(x[..., c], self.q)
            out[..., c] = np.interp(x[..., c], src_q, self.ref[:, c])
        return out


def compose(*fns):
    def f(x):
        for fn in fns:
            x = fn(x)
        return x
    return f


# ---------------------------------------------------------------- model + probes

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
net = models.resnet18(weights=models.ResNet18_Weights.DEFAULT).eval().to(DEVICE)
net.fc = torch.nn.Identity()


@torch.no_grad()
def embed(imgs):
    out = []
    for i in range(0, len(imgs), 64):
        b = torch.from_numpy(imgs[i:i + 64]).permute(0, 3, 1, 2)
        out.append(net(((b - MEAN) / STD).to(DEVICE)).cpu().numpy())
    return np.concatenate(out)


def clf():
    return make_pipeline(StandardScaler(), LogisticRegression(max_iter=3000, C=0.1, class_weight="balanced"))


def bal_acc(pred, y):
    return float(np.mean([(pred[y == k] == k).mean() for k in np.unique(y)]))


def cv_scores(X, y, repeats, seed=0):
    """Balanced accuracy per repeat (mean over its 5 folds)."""
    scores = []
    for r in range(repeats):
        folds = RepeatedStratifiedKFold(n_splits=5, n_repeats=1, random_state=seed + r).split(X, y)
        scores.append(np.mean([bal_acc(clf().fit(X[tr], y[tr]).predict(X[te]), y[te]) for tr, te in folds]))
    return np.array(scores)


def above_chance(bacc, k):
    return (bacc - 1 / k) / (1 - 1 / k)


def run_probes(E, rows):
    cls = np.array([r["class"] for r in rows])
    sess = np.array([r["session"] for r in rows])
    phone = np.array([r["phone"] for r in rows])
    date = np.array([r["date"] for r in rows])
    res = {}

    # session probe, per variety, averaged
    per = []
    for c in ("arabica", "robusta"):
        m = cls == c
        labels, y = np.unique(sess[m], return_inverse=True)
        s = cv_scores(E[m], y, repeats=5)
        per.append(above_chance(s, len(labels)))
    per = np.mean(per, 0)
    res["session"], res["session_sd"] = float(per.mean()), float(per.std())

    # day probe: iPhone 12 mini Robusta, dates with >= 10 photos
    m = (phone == "12mini") & (cls == "robusta")
    keep = [d for d, n in Counter(date[m]).items() if n >= 10]
    m &= np.isin(date, keep)
    labels, y = np.unique(date[m], return_inverse=True)
    s = above_chance(cv_scores(E[m], y, repeats=5), len(labels))
    res["day"], res["day_sd"] = float(s.mean()), float(s.std())

    # leaf probe: iPhone XR day 1
    m = phone == "XR"
    s = cv_scores(E[m], (cls[m] == "robusta").astype(int), repeats=10)
    res["leaf"], res["leaf_sd"] = float(s.mean()), float(s.std())

    # leave-one-phone-out, three both-variety phones
    y = (cls == "robusta").astype(int)
    per_phone = {}
    for held in ("XR", "12mini", "15"):
        tr = np.isin(phone, ["XR", "12mini", "15"]) & (phone != held)
        te = phone == held
        pred = clf().fit(E[tr], y[tr]).predict(E[te])
        per_phone[held] = bal_acc(pred, y[te])
    res["lopo"] = float(np.mean(list(per_phone.values())))
    res["lopo_per_phone"] = per_phone
    return res


def contact_sheet(imgs, rows, path, per_session=3):
    sessions = sorted({(r["class"], r["session"]) for r in rows})
    tiles = []
    for c, s in sessions:
        idx = [i for i, r in enumerate(rows) if r["class"] == c and r["session"] == s][:per_session]
        tiles.append(np.concatenate([imgs[i] for i in idx], 1))
    sheet = (np.concatenate(tiles, 0) * 255).astype(np.uint8)
    Image.fromarray(sheet).resize((sheet.shape[1] // 2, sheet.shape[0] // 2)).save(path, quality=85)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "sheets").mkdir(exist_ok=True)
    t0 = time.time()
    rows = load_rows()
    print(f"{len(rows)} photos (vivo excluded). sessions:")
    for (c, s), n in sorted(Counter((r["class"], r["session"]) for r in rows).items()):
        print(f"  {c:<8} {s:<16} {n}")
    base = np.stack([square224(r["path"]) for r in rows])
    print(f"loaded in {time.time() - t0:.0f}s")

    hm = HistMatch(base)
    variants = {
        "baseline": None,
        "per_image_std": per_image_std,
        "gray_world": gray_world,
        "shades_of_gray": shades_of_gray,
        "clahe": clahe,
        "hist_match": hm,
        "retinex": retinex,
        "grayscale": grayscale,
        "chromaticity": chromaticity,
        "gray_world+clahe": compose(gray_world, clahe),
        "grayscale+clahe": compose(grayscale, clahe),
        "retinex+grayscale": compose(retinex, grayscale),
    }

    results = []
    for name, fn in variants.items():
        t = time.time()
        imgs = base if fn is None else np.stack([fn(x) for x in base]).astype(np.float32)
        contact_sheet(imgs, rows, OUT / "sheets" / f"{name.replace('+', '_')}.jpg")
        res = {"variant": name, **run_probes(embed(imgs), rows), "seconds": round(time.time() - t, 1)}
        results.append(res)
        print(f"{name:<20} session {res['session']:.3f}  day {res['day']:.3f}  "
              f"leaf {res['leaf']:.3f}  lopo {res['lopo']:.3f}  ({res['seconds']}s)", flush=True)

    b = results[0]
    for r in results:
        r["promising"] = (r["session"] <= b["session"] - 0.15) and (r["leaf"] >= b["leaf"] - 0.05)
    json.dump(results, open(OUT / "results.json", "w"), indent=2)
    print(f"\ndone in {time.time() - t0:.0f}s -> {OUT / 'results.json'}")
    print("promising:", [r["variant"] for r in results if r["promising"]] or "none")


if __name__ == "__main__":
    main()
