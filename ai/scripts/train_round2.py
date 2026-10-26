"""Training on the next photo round, and the one-time vivo final test.

Data: data_round2/manifest.csv (prepare_round2.py) with hand boxes from
annotations/leaf_boxes_round2.csv (box_leaves.py round2); optionally the old
day-folder photos (iPhone XR / 12 mini / 15, hand boxes, never vivo).
Recipe: train_crop_lopo.py's current best (RECIPE below; leaf box + 8% margin,
gray-world + CLAHE, ImageNet ResNet-18, last layer only, Adam 1e-3, 15 epochs).

  python scripts/train_round2.py dev
      Training phones only; the vivo photos are not loaded. Every split keeps whole
      trees on one side (so every photo of a leaf is too) AND holds out a phone: trees
      are split into 3 folds balanced by variety; for each fold f and training phone P,
      train on the OTHER phones' photos of trees outside f, test on P's photos of trees
      in f. 3 seeds. Decided BEFORE running (2026-10-04, before any new photo exists):
        step 1, data: "new only" vs "new + old" with RECIPE. The final model uses
          "new + old" only if its mean is >= "new only"'s + 0.03; otherwise "new only".
          (Amended 2026-10-07, before any new photo existed: the round re-shoots LABELLED
          trees that likely also appear in the old photos, which gives "new + old" an
          unfair head start in dev -- it may have seen a test fold's trees on other days.
          The old photos also carry the day shortcut, so they must clearly help.)
          (Fixed 2026-10-10, before the real round-2 run: "new + old" kept the held-out phone's OLD photos in training
          -- the iPhone 15, 12 mini and XR were shot in September too -- so that phone was not unseen. Now a held-out
          phone has none of its photos in training, new or old. The rule (+0.03) is unchanged. A pipeline test on the
          10-09 photos alone, run with the leak, already gave "new only".)
        step 2, recipe: on the chosen data, RECIPE vs RECIPE + vertical flip + rotation
          (T-007: +0.028 on the old photos, every seed above the reference's best, but
          short of the +0.05 rule). Adopted only if its mean is higher AND its worst seed
          beats RECIPE's best seed; otherwise RECIPE.

  python scripts/train_round2.py dev --all [balanced]
      The same on data_round2_all/ (round2_set.py): the tool phones' photos plus the extra phone's (iPhone 12 mini,
      partly an iPhone XR on 10-09; shot outside the collection tool, every box checked by a person), results in
      experiments/round2_all[_balanced]/. Decided 2026-10-11, BEFORE any training on the extra phone's photos:
        * the XR shot 14 Arabica (A2) vs 34 Robusta (R1 leaves 17-35 + R2), so phone would stand in for variety:
          its R1 photos are left out -> 14 A (A2) + 15 R (R2). Both trees are in fold 1, so the XR is still a
          held-out test phone there (and only there).
        * the 12 mini shot 90 A vs 71 R (10-09: all of A1 but only R1 leaves 1-16). Run both ways: as shot, and
          "balanced" = its A1 leaves 17-35 left out (mirrors the R1 split) -> 71 A + 71 R.
      Steps 1 and 2 and their rules are unchanged.

  python scripts/train_round2.py dev swap3 | swap3_r4      (H-001, what-if; results in experiments/round2_<name>/)
      Hypothesis, NOT the official labels: some labelled trees were tagged with the wrong variety in the field.
      Found 2026-10-11 from the dev run's below-chance score: with frozen ResNet-18 features, holding out each shooting
      pair (A_k + R_k, shot back to back), pair 3 always scored reversed (A3 0.22, R3 0.17), and swapping only its
      labels lifted every other pair (mean 0.46 -> 0.62); after that swap R4 stayed lowest (0.34). A field check
      (Arabica: longer trunk, spaced branches; Robusta: thick, multi-stemmed near the ground) has not been made yet.
        swap3      A3 -> robusta, R3 -> arabica
        swap3_r4   the same, and R4 -> arabica
      Everything else as dev (folds recomputed from the swapped labels, as if they had been right from the start);
      step 1 only (flip/rotation was not adopted on these photos). Decided BEFORE running: the hypothesis is
      SUPPORTED if "new only" reaches a mean >= 0.55 (real labels: 0.444) with every held-out phone above 0.50.
      Caveat: the swap was chosen by looking at these same photos, so the score is optimistic; only an on-site
      check of the trees can change the official labels.

  python scripts/train_round2.py public probe                       (E-001: do public photos help?)
  python scripts/train_round2.py public [swap3 | swap3_r4]
      Public photos (data_public/, public_data.py): healthy RoCoLe leaves (all Robusta, Ecuador, on the plant) and
      healthy leaves of a Peruvian set (all Arabica, Saposoa; picked and laid on white paper -- JMuBEN2 was planned but
      turned out to be ~12 distinct close-ups). Only ever added to TRAINING; every score is on the round-2 photos with the
      dev splits (whole trees and the phone held out), so a model that only learned "which dataset" gains nothing
      there. The September photos are not used (H-001: "new only" in every label set). Results in
      experiments/public_round2[_<label set>]/. Decided 2026-10-26, BEFORE any training on the public photos:
        arms   "new only"       the reference (dev's numbers are reused after a spot check that they reproduce)
               "new + public"   + N_PUBLIC photos per source, a fixed seeded sample
               "public only"    no round-2 photo in training: it never sees our labels, so it is an independent
                                check of the label sets (H-001)
        probe  frozen ResNet-18 features of the crops + the logistic probe, every label set, N_PUBLIC = 200 and all.
               Full training goes ahead unless "new + public" is worse than "new only" by more than 0.02 in the
               probe, averaged over the three label sets; the full run uses the N with the higher probe mean
               (chosen on the dev splits: slightly optimistic).
        full   RECIPE, 3 seeds, one label set per run. "new + public" HELPS under a label set if its mean is
               >= "new only"'s + 0.05, its worst seed beats "new only"'s best seed, and it is better on every
               held-out phone. Which label set counts is settled by the on-site check of the trees, not here.
        check  "public only": per round-2 tree, the mean P(Robusta) over its photos; the tree-level AUC against
               each label set. It agrees with a label set if that AUC is >= 0.80 and >= every other set's + 0.10.
      Using public photos in the final model is a change to the paper's method: agreed with the adviser first.
      E-001 result (2026-10-26): probe gate STOP ("new + public" -0.04 / -0.05); "public only" called every round-2
      photo Robusta -- it learned the background (RoCoLe on the plant, peru on white paper), not the leaf.

  python scripts/train_round2.py public probe composite             (E-002: the public leaves on one background pool)
  python scripts/train_round2.py public composite [swap3 | swap3_r4]
      As E-001, with data_public/manifest_composite.csv (public_data.py composite): every public leaf cut out and
      pasted onto a random RoCoLe photo, so both varieties share backgrounds and pasting artefacts. Results in
      experiments/public_round2_composite[_<label set>]/. Decided 2026-10-26, before any training on composites:
      the same arms, probe gate, full-training rule and tree-AUC check as E-001; in addition, the background shortcut
      counts as removed only if "public only" predicts Robusta for 20-80% of the round-2 photos in the probe.
      Probe result: shortcut removed (72% / 78% Robusta); gate passed (+0.009 averaged; real +0.04 / +0.05, swap3 ~0,
      swap3_r4 -0.01 / -0.02) -> full training with all composites. Seen in the probe, NOT pre-declared: within each
      shooting day, "public only" put every Arabica tree below every Robusta tree under the REAL labels (10-09: A1, A2 <
      R1, R2; 10-10: A3, A4, A5 < R3, R4, R5), while all 10-10 trees scored higher than 10-09's (a day shift).
      Pre-declared for the full runs (written before them, 2026-10-26): within-day tree AUC of "public only" (mean
      P(Robusta) per tree, the 4 + 9 Arabica-Robusta pairs that share a shooting day, mean of the 3 seeds) under each
      label set; the real labels are SUPPORTED over H-001 if it is >= 0.85 under the real labels and <= 0.60 under
      swap3; H-001 is supported if the reverse holds; otherwise undecided.
      E-002 result: helps under no label set (real 0.444 -> 0.487, swap3 0.570 -> 0.571, swap3_r4 0.610 -> 0.590);
      "public only" 0.570 under the real labels (0.541 / 0.532 under the swaps); within-day AUC real 0.87, swap3
      0.80, swap3_r4 0.61 -> undecided.

  python scripts/train_round2.py public probe extra                 (E-003: more public leaves, other backbones)
      The E-002 composites, frozen features + the logistic probe, "public only" and "new + public" on the dev
      splits, every label set. Data: healthy composites vs healthy + rust composites (rust: the one disease in both
      sources; manifest_composite_rust.csv). Backbones: ResNet-18 vs DINOv2-B/14 vs ConvNeXt-T (M-001's best
      leaf-seers). Results in experiments/public_round2_extra/. Decided 2026-10-26, before running:
        rust     with ResNet-18, adopted if "public only" under the real labels gains >= 0.03 and drops no more than
                 0.02 under either swap; the same rule decides for "new + public".
        backbone on the adopted data, a backbone beats ResNet-18 if "public only" under the real labels is >= +0.05
                 AND better on every held-out phone (M-001's rule); a switch changes the paper -> adviser first.
        Every arm also reports the within-day tree AUC per label set (informational; the rule above is E-002's).
      E-003 result: rust not adopted (public only 0.551 -> 0.542); no backbone beats ResNet-18 (DINOv2-B 0.497,
      ConvNeXt-T 0.514). The public-only models disagree on the labels: ResNet-18 and ConvNeXt-T score best with the
      real labels, DINOv2-B with the swaps -> E-002's lean towards the real labels does not hold across backbones.

  python scripts/train_round2.py public onlyfull                    (E-004: deeper fine-tuning on public leaves)
      "Public only" full training on the healthy composites (no round-2 photo in training): RECIPE (last layer) vs
      RECIPE with layer4 also trained (AdamW 1e-4 / 1e-3, cosine; train_crop_lopo's "layer4" mode). One model per
      seed, 3 seeds, scored on the dev splits' test sets under every label set. Results in
      experiments/public_round2_onlyfull/. Decided 2026-10-26, before running: layer4 is adopted if, under the real
      labels, its mean is >= the last-layer recipe's + 0.05, its worst seed beats that recipe's best seed and it is
      better on every held-out phone (swaps reported, not part of the rule).

  python scripts/train_round2.py models
      The adviser's model comparison (M-001) repeated on the new photos, training phones
      only, with the same tree x phone splits as dev: frozen features from each model in
      model_probe.py + logistic regression. Decided BEFORE running (2026-10-06): a model
      other than ResNet-18 is worth full training only if its mean is >= ResNet-18's + 0.05
      AND it beats ResNet-18 on every held-out phone. Switching away from ResNet-18 changes
      the paper, so it would be agreed with the adviser first.

  python scripts/train_round2.py test
      The final test, run ONCE. Refuses to run unless experiments/vivo_test/acceptance.json
      exists (the pass bar, written before testing), and refuses to run again
      once experiments/vivo_test/LOCK exists. Trains the final model (seed 0) on every
      training-phone photo (+ old photos if dev chose them), then scores:
        primary    the new vivo photos (trees never seen in training)
        secondary  the old vivo photos (Sep sessions, mostly labelled trees the training phones also shot:
                   other days and leaves, NOT never-seen trees; informational only, never the pass/fail)
      Balanced accuracy with a 95% interval from a bootstrap over TREES (photos of one
      tree are not independent). Saves the model to coffee_classifier_round2.pt
      (not deployed).

Caveat: the old photos have no tree IDs. They are only ever added to TRAINING. The
2026-10-08 shoot re-photographs labelled trees that likely appear in the old photos, so
in dev "new + old" may have seen a test fold's trees (on other days): hence the +0.03
bar in step 1. The vivo test trees are previously unphotographed (unlabelled) trees,
shot on a later date, so the old photos cannot leak into the final test.
"""
import csv
import json
import re
import sys
import time
from collections import defaultdict
from datetime import datetime
from pathlib import Path

import numpy as np
import torch

import crop_probe as cp
import round2_set as r2
import preprocess_probe as pp
import train_crop_lopo as tcl

HERE = Path(__file__).resolve().parent.parent
DATA, BOXES, OUT = r2.DATA, r2.BOXES, r2.OUT   # --all: with the extra phone (round2_set.py)
TEST = HERE / "experiments" / "vivo_test"
SEEDS = (0, 1, 2)
OLD_PHONES = ("XR", "12mini", "15")
RECIPE = {"input": "crop", "train": "head", "epochs": 15, "norm": "gw_clahe"}
RECIPE_GEO = {**RECIPE, "geo_aug": True}
# --all: extra-phone photos left out by decision (phone, tree, leaves); extra-phone files are named <tree>_L<leaf>_...
EXTRA_LEAF = re.compile(r"^([AR]\d+)_L(\d+)_")
DROP_ALL = [("xr", "R1", range(17, 36))]
DROP_BALANCED = [("12mini", "A1", range(17, 36))]
BALANCED = r2.ALL and sys.argv[2:3] == ["balanced"]
if BALANCED:
    OUT = OUT.with_name(OUT.name + "_balanced")
# H-001 (what-if, see the docstring): tree -> variety used instead of the folder label
HYPOTHESES = {"swap3": {"arabica/3": "robusta", "robusta/3": "arabica"},
              "swap3_r4": {"arabica/3": "robusta", "robusta/3": "arabica", "robusta/4": "arabica"}}
HYPOTHESIS = sys.argv[2] if sys.argv[1:2] in (["dev"], ["public"]) and sys.argv[2:3] and sys.argv[2] in HYPOTHESES else None
if HYPOTHESIS:
    OUT = OUT.with_name(OUT.name + "_" + HYPOTHESIS)
# E-001: public photos (public_data.py); the dev results above are its "new only" reference
PUBLIC = HERE / "data_public"
N_PUBLIC = 200
COMPOSITE = sys.argv[1:2] == ["public"] and "composite" in sys.argv   # E-002
if COMPOSITE:
    sys.argv.remove("composite")
    HYPOTHESIS = sys.argv[2] if sys.argv[2:3] and sys.argv[2] in HYPOTHESES else None
    OUT = r2.OUT.with_name(r2.OUT.name + (f"_{HYPOTHESIS}" if HYPOTHESIS else ""))
PUBLIC_SET = "public_round2" + ("_composite" if COMPOSITE else "")
PUBLIC_MANIFEST = PUBLIC / ("manifest_composite.csv" if COMPOSITE else "manifest.csv")
REF = OUT
if sys.argv[1:2] == ["public"]:
    OUT = HERE / "experiments" / (PUBLIC_SET + (f"_{HYPOTHESIS}" if HYPOTHESIS else ""))


def dropped(r):
    m = EXTRA_LEAF.match(Path(r["file"]).name)
    rules = (DROP_ALL + (DROP_BALANCED if BALANCED else [])) if r2.ALL else []
    return bool(m) and any(r["phone"] == ph and m[1] == tree and int(m[2]) in leaves for ph, tree, leaves in rules)


def new_rows():
    boxes = {r["photo"]: r for r in csv.DictReader(open(BOXES, encoding="utf-8"))}
    rows, missing = [], defaultdict(int)
    for r in csv.DictReader(open(DATA / "manifest.csv", encoding="utf-8")):
        if dropped(r):
            missing["left out by decision"] += 1
            continue
        b = boxes.get(r["file"])
        if b is None or b["status"] != "ok":
            missing["no box" if b is None else "unusable"] += 1
            continue
        rows.append({**r, "class": HYPOTHESES.get(HYPOTHESIS, {}).get(r["tree"], r["variety"]), "path": DATA / r["file"], "photo_key": f"round2/{r['file']}",
                     "box": tuple(float(b[k]) for k in ("x0", "y0", "x1", "y1")),
                     **{f: str(b.get(f) or "") == "1" for f in cp.FLAGS}})
    return rows, dict(missing)


def old_rows(vivo=False):
    """Old day-folder photos with a hand box: training phones, or (vivo=True) the old vivo photos."""
    if vivo:
        rows = [dict(r, phone="vivo", path=pp.DATA / f'day{r["day"]}' / r["class"] / r["file"],
                     tree=f'old vivo day{r["day"]}')  # no tree IDs: the day stands in as the bootstrap unit
                for r in csv.DictReader(open(pp.DATA / "manifest.csv", encoding="utf-8")) if "vivo" in r["camera"]]
        return cp.attach_boxes(rows)[0]
    kept, _ = cp.attach_boxes(pp.load_rows())
    return [dict(r, tree=f'old {r["session"]}') for r in kept if r["phone"] in OLD_PHONES]


def tree_folds(rows, k=3, seed=0):
    """Tree -> fold, balanced by variety (each variety's trees dealt round-robin in a fixed shuffled order)."""
    rng = np.random.default_rng(seed)
    fold = {}
    for v in ("arabica", "robusta"):
        trees = sorted({r["tree"] for r in rows if r["class"] == v})
        rng.shuffle(trees)
        fold.update({t: i % k for i, t in enumerate(trees)})
    return fold


def balanced_acc(pred, y):
    return pp.bal_acc(np.asarray(pred), np.asarray(y))


def tree_bootstrap(pred, y, trees, n=2000, seed=0):
    rng = np.random.default_rng(seed)
    pred, y, trees = map(np.asarray, (pred, y, trees))
    by_tree = {t: np.where(trees == t)[0] for t in np.unique(trees)}
    keys = list(by_tree)
    vals = []
    for _ in range(n):
        idx = np.concatenate([by_tree[keys[i]] for i in rng.integers(0, len(keys), len(keys))])
        if len(np.unique(y[idx])) == 2:
            vals.append(balanced_acc(pred[idx], y[idx]))
    return [float(np.percentile(vals, 2.5)), float(np.percentile(vals, 97.5))]


def dev():
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    new, missing = new_rows()
    new = [r for r in new if r["role"] == "train"]  # vivo never loaded here
    old = old_rows()
    rows = new + old
    imgs = tcl.load_cache(rows)
    is_new = np.array([k < len(new) for k in range(len(rows))])
    phone = np.array([r["phone"] for r in rows])
    phone_low = np.array([p.lower() for p in phone])   # old photos say "XR", new ones "xr" (same phone)
    fold = tree_folds(new)
    f = np.array([fold.get(r["tree"], -1) for r in rows])
    y = np.array([int(r["class"] == "robusta") for r in rows])
    phones = sorted({r["phone"] for r in new})
    print(f"new: {len(new)} training-phone photos ({missing or 'all boxed'}), phones {phones}, "
          f"{len(fold)} trees; old: {len(old)} photos; folds {np.bincount(list(fold.values()))} trees")

    out = {"runs": [], "phones": phones, "n_new": len(new), "n_old": len(old)}

    def run(name, use_old, recipe):
        for seed in SEEDS:
            for k in range(3):
                for held in phones:
                    te = np.where(is_new & (f == k) & (phone == held))[0]
                    # the held-out phone is unseen: none of its photos, new OR old, are in training
                    tr = np.where((is_new & (f != k) & (phone != held)) | ((~is_new & (phone_low != held.lower())) if use_old else False))[0]
                    if len(te) == 0 or len(np.unique(y[te])) < 2:
                        continue
                    res = tcl.train_eval(imgs, rows, tr, te, recipe, seed, print)
                    print(f"{name:<10} seed {seed} fold {k} test {held}: train {len(tr)} test {len(te)}  bacc {res['bacc']:.3f}")
                    out["runs"].append({"config": name, "seed": seed, "fold": k, "held_out": held, "bacc": res["bacc"],
                                        "pred_robusta": res["pred_robusta"], "n_train": int(len(tr)), "n_test": int(len(te))})
        rs = [r for r in out["runs"] if r["config"] == name]
        s = {"mean": float(np.mean([r["bacc"] for r in rs])),
             "seed_means": [float(np.mean([r["bacc"] for r in rs if r["seed"] == sd])) for sd in SEEDS],
             "per_phone": {h: float(np.mean([r["bacc"] for r in rs if r["held_out"] == h])) for h in phones}}
        print(f"{name:<22} mean {s['mean']:.3f}  seeds {[round(v, 3) for v in s['seed_means']]}  per phone {s['per_phone']}")
        return s

    summ = {"new only": run("new only", False, RECIPE), "new + old": run("new + old", True, RECIPE)}
    data = "new + old" if summ["new + old"]["mean"] >= summ["new only"]["mean"] + 0.03 else "new only"
    print(f"step 1 (pre-declared): final model uses {data}")
    if HYPOTHESIS:   # what-if: step 1 only, then the pre-declared verdict
        a = summ["new only"]
        ok = a["mean"] >= 0.55 and all(v > 0.50 for v in a["per_phone"].values())
        print(f"H-001 {HYPOTHESIS}: new only {a['mean']:.3f} -> hypothesis {'SUPPORTED' if ok else 'NOT supported'} (pre-declared)")
        out.update(summary=summ, hypothesis=HYPOTHESIS, relabel=HYPOTHESES[HYPOTHESIS], supported=bool(ok),
                   total_seconds=round(time.time() - t0))
        json.dump(out, open(OUT / "dev_results.json", "w"), indent=1)
        return
    geo = f"{data}, + flip/rotation"
    summ[geo] = run(geo, data == "new + old", RECIPE_GEO)
    a, b = summ[data], summ[geo]
    use_geo = b["mean"] > a["mean"] and min(b["seed_means"]) > max(a["seed_means"])
    print(f"step 2 (pre-declared): flip/rotation {b['mean'] - a['mean']:+.3f} -> {'ADOPTED' if use_geo else 'not adopted'}")
    out.update(summary=summ, final_uses=data, final_geo_aug=bool(use_geo), total_seconds=round(time.time() - t0))
    json.dump(out, open(OUT / "dev_results.json", "w"), indent=1)


def public_rows(n=N_PUBLIC, seed=0, manifest=None):
    """data_public/ photos with a box (public_data.py): n per source (None = all), a fixed seeded order, so the
    n-photo sample is always the start of the full list. Only ever used for training."""
    rows = [r for r in csv.DictReader(open(manifest or PUBLIC_MANIFEST, encoding="utf-8")) if r["status"] == "ok"]
    rng = np.random.default_rng(seed)
    out = []
    for src in sorted({r["source"] for r in rows}):
        rs = [r for r in rows if r["source"] == src]
        rng.shuffle(rs)
        out += [{"class": r["variety"], "path": PUBLIC / r["file"], "photo_key": f"public/{r['file']}", "phone": src,
                 "tree": f"public {src}", "rank": i, "box": tuple(float(r[k]) for k in ("x0", "y0", "x1", "y1")),
                 **{f: False for f in cp.FLAGS}} for i, r in enumerate(rs[:n])]
    return out


def label_as(r, hyp):
    """A round-2 photo's variety under a label set (None = the real labels)."""
    return HYPOTHESES.get(hyp, {}).get(r["tree"], r["variety"])


def tree_auc(p_robusta, rows, hyp):
    """Tree-level AUC: each round-2 tree's mean P(Robusta) against its variety under a label set."""
    from sklearn.metrics import roc_auc_score
    trees = sorted({r["tree"] for r in rows})
    mean_p = {t: float(np.mean([p for p, r in zip(p_robusta, rows) if r["tree"] == t])) for t in trees}
    auc = roc_auc_score([int(label_as({"tree": t, "variety": t.split("/")[0]}, hyp) == "robusta") for t in trees],
                        [mean_p[t] for t in trees])
    return float(auc), mean_p


def within_day_auc(mean_p, rows, hyp):
    """Share of (Arabica tree, Robusta tree) pairs shot on the same day where the Robusta tree has the higher mean
    P(Robusta), under a label set (ties count half)."""
    day = {r["tree"]: r["date"] for r in rows}
    var = {t: label_as({"tree": t, "variety": t.split("/")[0]}, hyp) for t in mean_p}
    pairs = [(a, b) for a in mean_p for b in mean_p if var[a] == "arabica" and var[b] == "robusta" and day[a] == day[b]]
    return float(np.mean([1.0 if mean_p[b] > mean_p[a] else 0.5 if mean_p[b] == mean_p[a] else 0.0 for a, b in pairs]))


def public_verdicts(aucs):
    """The pre-declared 'public only' check: which label set (if any) it agrees with."""
    best = max(aucs, key=aucs.get)
    ok = aucs[best] >= 0.80 and all(aucs[best] >= v + 0.10 for k, v in aucs.items() if k != best)
    return best if ok else None


def public_probe():
    """E-001 probe (see the docstring): frozen ResNet-18 features of the crops + the logistic probe, every label set."""
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    new = [r for r in new_rows()[0] if r["role"] == "train"]  # vivo never loaded here
    pub = public_rows(None)
    rows = new + pub
    norm = pp.compose(pp.gray_world, pp.clahe)
    crops = []
    for r in rows:
        x, reg = cp.leaf_crop(r["path"], r["box"])
        crops.append(cp.leaf_only(norm, reg)(x))
    E = pp.embed(np.stack(crops).astype(np.float32))
    is_new = np.arange(len(rows)) < len(new)
    phone = np.array([r["phone"] for r in rows])
    rank = np.array([r.get("rank", -1) for r in rows])
    phones = sorted({r["phone"] for r in new})
    srcs = {s: int((phone == s).sum()) for s in sorted({r["phone"] for r in pub})}
    print(f"new: {len(new)} photos, phones {phones}; public: {srcs}")
    sizes = {"200": ~is_new & (rank < 200), "all": ~is_new}
    labels = {"real": None, "swap3": "swap3", "swap3_r4": "swap3_r4"}
    out = {"n_new": len(new), "public": srcs, "label_sets": {}}
    for name, hyp in labels.items():
        y = np.array([int((label_as(r, hyp) if k < len(new) else r["class"]) == "robusta") for k, r in enumerate(rows)])
        fold = tree_folds([dict(r, **{"class": label_as(r, hyp)}) for r in new])
        f = np.array([fold.get(r["tree"], -1) for r in rows])
        arms = {"new only": (True, np.zeros(len(rows), bool))}
        arms.update({f"new + public {s}": (True, m) for s, m in sizes.items()})
        arms.update({f"public only {s}": (False, m) for s, m in sizes.items()})
        res = {}
        for arm, (use_new, pub_mask) in arms.items():
            scores = defaultdict(list)
            for k in range(3):
                for held in phones:
                    te = is_new & (f == k) & (phone == held)
                    tr = (is_new & (f != k) & (phone != held) if use_new else np.zeros(len(rows), bool)) | pub_mask
                    if te.sum() and len(np.unique(y[te])) == 2:
                        pred = pp.clf().fit(E[tr], y[tr]).predict(E[te])
                        scores[held].append((pp.bal_acc(pred, y[te]), float(pred.mean())))
            res[arm] = {"mean": float(np.mean([b for v in scores.values() for b, _ in v])),
                        "pred_robusta": float(np.mean([p for v in scores.values() for _, p in v])),
                        "per_phone": {h: float(np.mean([b for b, _ in v])) for h, v in scores.items()}}
            print(f"[{name:<8}] {arm:<18} mean {res[arm]['mean']:.3f}  predicts Robusta {res[arm]['pred_robusta']:.0%}  "
                  f"per phone {({h: round(v, 3) for h, v in res[arm]['per_phone'].items()})}")
        out["label_sets"][name] = res
    # "public only", fitted once on the public photos: per-tree P(Robusta) and the tree-level AUC under each label set
    out["public_only_trees"] = {}
    for s, m in sizes.items():
        y_pub = np.array([int(r["class"] == "robusta") for r in rows])
        p = pp.clf().fit(E[m], y_pub[m]).predict_proba(E[is_new])[:, 1]
        aucs = {name: tree_auc(p, new, hyp)[0] for name, hyp in labels.items()}
        out["public_only_trees"][s] = {"tree_auc": aucs, "agrees_with": public_verdicts(aucs),
                                       "mean_p_robusta": tree_auc(p, new, None)[1]}
        print(f"public only {s}: tree AUC {({k: round(v, 3) for k, v in aucs.items()})} -> agrees with "
              f"{public_verdicts(aucs) or 'no label set (pre-declared: AUC >= 0.80 and >= others + 0.10)'}")
    # the pre-declared gate for full training
    gain = {s: float(np.mean([out["label_sets"][n][f"new + public {s}"]["mean"] - out["label_sets"][n]["new only"]["mean"]
                              for n in labels])) for s in sizes}
    best = max(gain, key=gain.get)
    share = {s: out["label_sets"]["real"][f"public only {s}"]["pred_robusta"] for s in sizes}
    out.update(gain_vs_new_only=gain, n_public=None if best == "all" else int(best),
               full_training=bool(gain[best] >= -0.02), total_seconds=round(time.time() - t0),
               public_only_pred_robusta=share, shortcut_removed={s: bool(0.2 <= v <= 0.8) for s, v in share.items()})
    print(f"'public only' predicts Robusta for {({s: f'{v:.0%}' for s, v in share.items()})} of round-2 photos -> "
          f"background shortcut removed (pre-declared 20-80%): {out['shortcut_removed']}")
    print(f"probe gate (pre-declared): 'new + public' vs 'new only', averaged over label sets {gain} -> "
          f"{'full training with ' + best + ' per source' if out['full_training'] else 'STOP: no full training'}")
    json.dump(out, open(OUT / "probe.json", "w"), indent=1)


def public():
    """E-001 full training under one label set (see the docstring)."""
    probe = json.load(open(HERE / "experiments" / PUBLIC_SET / "probe.json"))
    if not probe["full_training"]:
        sys.exit(f"The probe gate said stop (experiments/{PUBLIC_SET}/probe.json): no full training.")
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    new, _ = new_rows()
    new = [r for r in new if r["role"] == "train"]  # vivo never loaded here
    pub = public_rows(probe["n_public"])
    rows = new + pub
    imgs = tcl.load_cache(rows)
    is_new = np.arange(len(rows)) < len(new)
    phone = np.array([r["phone"] for r in rows])
    fold = tree_folds(new)
    f = np.array([fold.get(r["tree"], -1) for r in rows])
    y = np.array([int(r["class"] == "robusta") for r in rows])
    phones = sorted({r["phone"] for r in new})
    ref = json.load(open(REF / "dev_results.json"))
    ref_runs = [r for r in ref["runs"] if r["config"] == "new only"]
    print(f"label set {HYPOTHESIS or 'real'}: new {len(new)}, public {len(pub)} ({probe['n_public'] or 'all'} per source); "
          f"reference 'new only' from {REF.name}/dev_results.json")

    # spot check: dev's first 'new only' split must reproduce on this machine, or its numbers can't be reused
    r0 = ref_runs[0]
    te = np.where(is_new & (f == r0["fold"]) & (phone == r0["held_out"]))[0]
    tr = np.where(is_new & (f != r0["fold"]) & (phone != r0["held_out"]))[0]
    again = tcl.train_eval(imgs, rows, tr, te, RECIPE, r0["seed"], print)["bacc"]
    print(f"reference spot check: seed {r0['seed']} fold {r0['fold']} {r0['held_out']}: {again:.4f} now vs {r0['bacc']:.4f} in dev")
    if abs(again - r0["bacc"]) > 0.02:
        sys.exit("The reference does not reproduce (> 0.02 apart): re-run train_round2.py dev on this machine first.")

    out = {"label_set": HYPOTHESIS or "real", "n_new": len(new), "n_public": len(pub), "per_source": probe["n_public"],
           "spot_check": {"now": again, "dev": r0["bacc"]}, "runs": []}
    for seed in SEEDS:
        for k in range(3):
            for held in phones:
                te = np.where(is_new & (f == k) & (phone == held))[0]
                tr = np.where((is_new & (f != k) & (phone != held)) | ~is_new)[0]
                if len(te) == 0 or len(np.unique(y[te])) < 2:
                    continue
                res = tcl.train_eval(imgs, rows, tr, te, RECIPE, seed, print)
                print(f"new + public seed {seed} fold {k} test {held}: train {len(tr)} test {len(te)}  bacc {res['bacc']:.3f}")
                out["runs"].append({"config": "new + public", "seed": seed, "fold": k, "held_out": held, "bacc": res["bacc"],
                                    "pred_robusta": res["pred_robusta"], "n_train": int(len(tr)), "n_test": int(len(te))})

    # 'public only': one model per seed on the public photos, scored on the same test sets and per tree
    pub_idx, new_idx = np.where(~is_new)[0], np.where(is_new)[0]
    out["public_only_trees"] = []
    for seed in SEEDS:
        m, _ = tcl.fit(imgs, rows, pub_idx, RECIPE, seed)
        p, _ = tcl.predict_proba(m, imgs, rows, new_idx, RECIPE, seed)
        p = p[:, 1].numpy()
        pred = (p > 0.5).astype(int)
        for k in range(3):
            for held in phones:
                te = is_new[new_idx] & (f[new_idx] == k) & (phone[new_idx] == held)
                if te.sum() and len(np.unique(y[new_idx][te])) == 2:
                    out["runs"].append({"config": "public only", "seed": seed, "fold": k, "held_out": held,
                                        "bacc": pp.bal_acc(pred[te], y[new_idx][te]), "pred_robusta": float(pred[te].mean()),
                                        "n_train": int(len(pub_idx)), "n_test": int(te.sum())})
        aucs = {name: tree_auc(p, new, hyp)[0] for name, hyp in (("real", None), ("swap3", "swap3"), ("swap3_r4", "swap3_r4"))}
        mean_p = tree_auc(p, new, None)[1]
        within = {name: within_day_auc(mean_p, new, hyp) for name, hyp in (("real", None), ("swap3", "swap3"), ("swap3_r4", "swap3_r4"))}
        out["public_only_trees"].append({"seed": seed, "tree_auc": aucs, "within_day_auc": within, "mean_p_robusta": mean_p})
        print(f"public only seed {seed}: tree AUC {({k: round(v, 3) for k, v in aucs.items()})}  "
              f"within-day {({k: round(v, 3) for k, v in within.items()})}")

    def summary(runs):
        return {"mean": float(np.mean([r["bacc"] for r in runs])),
                "seed_means": [float(np.mean([r["bacc"] for r in runs if r["seed"] == sd])) for sd in SEEDS],
                "pred_robusta": float(np.mean([r["pred_robusta"] for r in runs])),
                "per_phone": {h: float(np.mean([r["bacc"] for r in runs if r["held_out"] == h])) for h in phones}}
    summ = {"new only (dev)": summary(ref_runs), **{c: summary([r for r in out["runs"] if r["config"] == c])
                                                   for c in ("new + public", "public only")}}
    for c, s in summ.items():
        print(f"{c:<16} mean {s['mean']:.3f}  seeds {[round(v, 3) for v in s['seed_means']]}  "
              f"predicts Robusta {s['pred_robusta']:.0%}  per phone {({h: round(v, 3) for h, v in s['per_phone'].items()})}")
    a, b = summ["new only (dev)"], summ["new + public"]
    helps = bool(b["mean"] >= a["mean"] + 0.05 and min(b["seed_means"]) > max(a["seed_means"])
                 and all(b["per_phone"][h] > a["per_phone"][h] for h in phones))
    aucs = {k: float(np.mean([s["tree_auc"][k] for s in out["public_only_trees"]])) for k in out["public_only_trees"][0]["tree_auc"]}
    within = {k: float(np.mean([s["within_day_auc"][k] for s in out["public_only_trees"]])) for k in aucs}
    labels_verdict = ("real labels" if within["real"] >= 0.85 and within["swap3"] <= 0.60 else
                      "H-001" if within["swap3"] >= 0.85 and within["real"] <= 0.60 else "undecided")
    out.update(summary=summ, helps=helps, public_only_tree_auc=aucs, public_only_agrees_with=public_verdicts(aucs),
               public_only_within_day_auc=within, labels_supported=labels_verdict, total_seconds=round(time.time() - t0))
    print(f"'public only' within-day tree AUC {({k: round(v, 3) for k, v in within.items()})} -> supports: "
          f"{labels_verdict} (pre-declared: >= 0.85 for one, <= 0.60 for the other)")
    print(f"'new + public' {b['mean'] - a['mean']:+.3f} vs 'new only' -> {'HELPS' if helps else 'does not help'} "
          f"under the {HYPOTHESIS or 'real'} labels (pre-declared)")
    print(f"'public only' tree AUC (mean of seeds) {({k: round(v, 3) for k, v in aucs.items()})} -> agrees with "
          f"{public_verdicts(aucs) or 'no label set'}")
    json.dump(out, open(OUT / "results.json", "w"), indent=1)


def public_extra_probe():
    """E-003 probe (see the docstring): healthy vs healthy + rust composites, ResNet-18 vs DINOv2-B vs ConvNeXt-T."""
    import model_probe as mp
    out_dir = HERE / "experiments" / "public_round2_extra"
    out_dir.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    new = [r for r in new_rows()[0] if r["role"] == "train"]  # vivo never loaded here
    healthy = public_rows(None, manifest=PUBLIC / "manifest_composite.csv")
    rust = public_rows(None, manifest=PUBLIC / "manifest_composite_rust.csv")
    rows = new + healthy + rust
    kind = np.array(["new"] * len(new) + ["healthy"] * len(healthy) + ["rust"] * len(rust))
    norm = pp.compose(pp.gray_world, pp.clahe)
    crops = []
    for r in rows:
        x, reg = cp.leaf_crop(r["path"], r["box"])
        crops.append(cp.leaf_only(norm, reg)(x))
    crops = np.stack(crops).astype(np.float32)
    is_new, phone = kind == "new", np.array([r["phone"] for r in rows])
    phones = sorted({r["phone"] for r in new})
    days = {r["tree"]: r["date"] for r in new}
    print(f"new {len(new)}; healthy composites {len(healthy)}; rust composites {len(rust)} "
          f"({ {s: int(((kind == 'rust') & (phone == s)).sum()) for s in ('peru', 'rocole')} })")
    labels = {"real": None, "swap3": "swap3", "swap3_r4": "swap3_r4"}
    data = {"healthy": kind == "healthy", "healthy + rust": kind != "new"}
    out = {"n_new": len(new), "n_healthy": len(healthy), "n_rust": len(rust), "results": {}}
    for bb in ("resnet18", "dinov2_b14", "convnext_tiny"):
        m, nrm, _ = mp.load(bb)
        E = mp.embed(m.eval().to(mp.DEV), nrm, crops)
        del m
        torch.cuda.empty_cache()
        for dname, pub in data.items():
            y_pub = np.array([int(r["class"] == "robusta") for r in rows])
            p_all = pp.clf().fit(E[pub], y_pub[pub]).predict_proba(E[is_new])[:, 1]   # "public only": no fold needed
            mean_p = {t: float(np.mean([p for p, r in zip(p_all, new) if r["tree"] == t])) for t in days}
            for lname, hyp in labels.items():
                y = np.array([int((label_as(r, hyp) if k < len(new) else r["class"]) == "robusta") for k, r in enumerate(rows)])
                fold = tree_folds([dict(r, **{"class": label_as(r, hyp)}) for r in new])
                f = np.array([fold.get(r["tree"], -1) for r in rows])
                for arm in ("public only", "new + public"):
                    scores = defaultdict(list)
                    for k in range(3):
                        for held in phones:
                            te = is_new & (f == k) & (phone == held)
                            if not te.sum() or len(np.unique(y[te])) < 2:
                                continue
                            if arm == "public only":
                                pred = (p_all[te[is_new]] > 0.5).astype(int)
                            else:
                                tr = (is_new & (f != k) & (phone != held)) | pub
                                pred = pp.clf().fit(E[tr], y[tr]).predict(E[te])
                            scores[held].append((pp.bal_acc(pred, y[te]), float(pred.mean())))
                    res = {"mean": float(np.mean([b for v in scores.values() for b, _ in v])),
                           "pred_robusta": float(np.mean([p for v in scores.values() for _, p in v])),
                           "per_phone": {h: float(np.mean([b for b, _ in v])) for h, v in scores.items()}}
                    if arm == "public only":
                        res["within_day_auc"] = within_day_auc(mean_p, new, hyp)
                    out["results"][f"{bb} | {dname} | {arm} | {lname}"] = res
                    print(f"{bb:<13} {dname:<15} {arm:<13} [{lname:<8}] mean {res['mean']:.3f}  Robusta {res['pred_robusta']:.0%}  "
                          + (f"within-day {res['within_day_auc']:.2f}  " if arm == "public only" else "")
                          + f"per phone {({h: round(v, 3) for h, v in res['per_phone'].items()})}", flush=True)
    R = out["results"]
    g = lambda bb, d, arm, l: R[f"{bb} | {d} | {arm} | {l}"]["mean"]
    rust_ok = {arm: bool(g("resnet18", "healthy + rust", arm, "real") >= g("resnet18", "healthy", arm, "real") + 0.03
                         and all(g("resnet18", "healthy + rust", arm, l) >= g("resnet18", "healthy", arm, l) - 0.02
                                 for l in ("swap3", "swap3_r4"))) for arm in ("public only", "new + public")}
    d = "healthy + rust" if rust_ok["public only"] else "healthy"
    ref = R[f"resnet18 | {d} | public only | real"]
    bb_ok = {bb: bool(g(bb, d, "public only", "real") >= ref["mean"] + 0.05 and
                      all(R[f"{bb} | {d} | public only | real"]["per_phone"][h] > ref["per_phone"][h] for h in phones))
             for bb in ("dinov2_b14", "convnext_tiny")}
    out.update(rust_adopted=rust_ok, data_for_backbones=d, backbone_beats_resnet18=bb_ok, total_seconds=round(time.time() - t0))
    print(f"rust (pre-declared): {rust_ok}; backbones vs ResNet-18 on '{d}' (pre-declared): {bb_ok}")
    json.dump(out, open(out_dir / "probe.json", "w"), indent=1)


def public_only_full():
    """E-004 (see the docstring): public-only models, last layer vs + layer4, scored on round-2 photos."""
    out_dir = HERE / "experiments" / "public_round2_onlyfull"
    out_dir.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    new = [r for r in new_rows()[0] if r["role"] == "train"]  # vivo never loaded here
    pub = public_rows(None, manifest=PUBLIC / "manifest_composite.csv")
    rows = new + pub
    imgs = tcl.load_cache(rows)
    new_idx, pub_idx = np.arange(len(new)), np.arange(len(new), len(rows))
    phone = np.array([r["phone"] for r in new])
    phones = sorted(set(phone))
    labels = {"real": None, "swap3": "swap3", "swap3_r4": "swap3_r4"}
    splits = {}
    for name, hyp in labels.items():
        y = np.array([int(label_as(r, hyp) == "robusta") for r in new])
        fold = tree_folds([dict(r, **{"class": label_as(r, hyp)}) for r in new])
        f = np.array([fold[r["tree"]] for r in new])
        splits[name] = (y, [(k, h, (f == k) & (phone == h)) for k in range(3) for h in phones])
    configs = {"last layer (RECIPE)": RECIPE, "+ layer4": {**RECIPE, "train": "layer4"}}
    out = {"n_new": len(new), "n_public": len(pub), "runs": [], "trees": []}
    for cname, cfg in configs.items():
        for seed in SEEDS:
            m, info = tcl.fit(imgs, rows, pub_idx, cfg, seed)
            p, _ = tcl.predict_proba(m, imgs, rows, new_idx, cfg, seed)
            p = p[:, 1].numpy()
            pred = (p > 0.5).astype(int)
            mean_p = {t: float(np.mean(p[[r["tree"] == t for r in new]])) for t in sorted({r["tree"] for r in new})}
            for name, (y, sp) in splits.items():
                for k, h, te in sp:
                    if te.sum() and len(np.unique(y[te])) == 2:
                        out["runs"].append({"config": cname, "labels": name, "seed": seed, "fold": k, "held_out": h,
                                            "bacc": pp.bal_acc(pred[te], y[te]), "pred_robusta": float(pred[te].mean())})
            out["trees"].append({"config": cname, "seed": seed, "mean_p_robusta": mean_p, "losses": info["losses"],
                                 "within_day_auc": {n: within_day_auc(mean_p, new, h) for n, h in labels.items()}})
            print(f"{cname:<20} seed {seed}: " + "  ".join(
                f"{n} {np.mean([r['bacc'] for r in out['runs'] if r['config'] == cname and r['labels'] == n and r['seed'] == seed]):.3f}"
                for n in labels) + f"  loss {info['losses'][0]:.3f} -> {info['losses'][-1]:.3f}", flush=True)
            del m
            torch.cuda.empty_cache()
    summ = {}
    for cname in configs:
        for name in labels:
            rs = [r for r in out["runs"] if r["config"] == cname and r["labels"] == name]
            summ[f"{cname} | {name}"] = {
                "mean": float(np.mean([r["bacc"] for r in rs])),
                "seed_means": [float(np.mean([r["bacc"] for r in rs if r["seed"] == s])) for s in SEEDS],
                "pred_robusta": float(np.mean([r["pred_robusta"] for r in rs])),
                "per_phone": {h: float(np.mean([r["bacc"] for r in rs if r["held_out"] == h])) for h in phones},
                "within_day_auc": float(np.mean([t["within_day_auc"][name] for t in out["trees"] if t["config"] == cname]))}
            s = summ[f"{cname} | {name}"]
            print(f"{cname:<20} [{name:<8}] mean {s['mean']:.3f}  seeds {[round(v, 3) for v in s['seed_means']]}  "
                  f"Robusta {s['pred_robusta']:.0%}  within-day {s['within_day_auc']:.2f}  "
                  f"per phone {({h: round(v, 3) for h, v in s['per_phone'].items()})}")
    a, b = summ["last layer (RECIPE) | real"], summ["+ layer4 | real"]
    adopted = bool(b["mean"] >= a["mean"] + 0.05 and min(b["seed_means"]) > max(a["seed_means"])
                   and all(b["per_phone"][h] > a["per_phone"][h] for h in phones))
    out.update(summary=summ, layer4_adopted=adopted, total_seconds=round(time.time() - t0))
    print(f"layer4 {b['mean'] - a['mean']:+.3f} under the real labels -> {'ADOPTED' if adopted else 'not adopted'} (pre-declared)")
    json.dump(out, open(out_dir / "results.json", "w"), indent=1)


MODEL_NAMES = ("resnet18", "efficientnet_b0", "mobilenet_v3_l", "convnext_tiny", "dinov2_s14", "dinov2_b14",
               "clip_b16", "bioclip")


def models():
    import model_probe as mp
    OUT.mkdir(parents=True, exist_ok=True)
    new, _ = new_rows()
    new = [r for r in new if r["role"] == "train"]  # vivo never loaded here
    crops, regions = zip(*(cp.leaf_crop(r["path"], r["box"]) for r in new))
    norm = pp.compose(pp.gray_world, pp.clahe)
    imgs = np.stack([cp.leaf_only(norm, reg)(x) for x, reg in zip(crops, regions)]).astype(np.float32)
    phone = np.array([r["phone"] for r in new])
    fold = tree_folds(new)
    f = np.array([fold[r["tree"]] for r in new])
    y = np.array([int(r["class"] == "robusta") for r in new])
    out = {}
    for name in MODEL_NAMES:
        m, nrm, clip = mp.load(name)
        E = mp.embed(m.eval().to(mp.DEV), nrm, imgs, clip is not None)
        scores = defaultdict(list)
        for k in range(3):
            for held in sorted(set(phone)):
                te, tr = (f == k) & (phone == held), (f != k) & (phone != held)
                if te.sum() and len(np.unique(y[te])) == 2:
                    scores[held].append(pp.bal_acc(pp.clf().fit(E[tr], y[tr]).predict(E[te]), y[te]))
        out[name] = {"mean": float(np.mean([v for vs in scores.values() for v in vs])),
                     "per_phone": {h: float(np.mean(v)) for h, v in scores.items()}}
        print(f"{name:<16} mean {out[name]['mean']:.3f}  per phone {({h: round(v, 3) for h, v in out[name]['per_phone'].items()})}")
        del m
        torch.cuda.empty_cache()
    ref = out["resnet18"]
    for name, r in out.items():
        r["advances"] = name != "resnet18" and r["mean"] >= ref["mean"] + 0.05 and             all(r["per_phone"][h] > ref["per_phone"][h] for h in ref["per_phone"])
    json.dump(out, open(OUT / "model_probe_round2.json", "w"), indent=1)
    print(f"worth full training (pre-declared rule): {[n for n, r in out.items() if r['advances']] or 'none -- keep ResNet-18'}")


def test():
    acc_file, lock = TEST / "acceptance.json", TEST / "LOCK"
    if not acc_file.exists():
        sys.exit(f"Refusing: write the pass bar to {acc_file} BEFORE the test "
                 '(e.g. {"balanced_accuracy_at_least": 0.70, "ci_lower_at_least": 0.60, "agreed_by": "...", "date": "..."})')
    if lock.exists():
        sys.exit(f"Refusing: the vivo test already ran ({lock.read_text().strip()}). It can only be used once.")
    dev_res = json.load(open(OUT / "dev_results.json"))
    bar = json.load(open(acc_file))
    lock.write_text(f"started {datetime.now().isoformat(timespec='seconds')}\n")  # written first: a crash still counts as used

    new, _ = new_rows()
    train_rows = [r for r in new if r["role"] == "train"] + (old_rows() if dev_res["final_uses"] == "new + old" else [])
    test_new = [r for r in new if r["role"] == "test"]
    test_old = old_rows(vivo=True)
    rows = train_rows + test_new + test_old
    imgs = tcl.load_cache(rows)
    n_tr, n_new = len(train_rows), len(test_new)
    recipe = RECIPE_GEO if dev_res.get("final_geo_aug") else RECIPE
    m, _ = tcl.fit(imgs, rows, np.arange(n_tr), recipe, 0)

    report = {"bar": bar, "final_uses": dev_res["final_uses"], "geo_aug": recipe is RECIPE_GEO, "n_train": n_tr}
    for name, idx in (("primary: new vivo photos", np.arange(n_tr, n_tr + n_new)),
                      ("secondary: old vivo photos (Sep, likely trees seen in training; informational)", np.arange(n_tr + n_new, len(rows)))):
        p, y = tcl.predict_proba(m, imgs, rows, idx, recipe, 0)
        pred = p.argmax(1).numpy()
        trees = [rows[i]["tree"] for i in idx]
        report[name] = {"n": int(len(idx)), "trees": len(set(trees)), "balanced_accuracy": balanced_acc(pred, y),
                        "ci95": tree_bootstrap(pred, y, trees), "pred_robusta": float(pred.mean()),
                        "per_variety_correct": {v: float((pred[y == k] == k).mean()) for k, v in enumerate(("arabica", "robusta"))}}
        print(name, report[name])
    prim = report["primary: new vivo photos"]
    report["passed"] = bool(prim["balanced_accuracy"] >= bar.get("balanced_accuracy_at_least", 1)
                            and prim["ci95"][0] > bar.get("ci_lower_at_least", 1))
    json.dump(report, open(TEST / "results.json", "w"), indent=1)
    torch.save({"model_state_dict": m.state_dict(), "recipe": recipe, "classes": ["arabica", "robusta"],
                "notes": f"Round-2 model, vivo test {'passed' if report['passed'] else 'did not pass'}: "
                         f"{prim['balanced_accuracy']:.3f} [{prim['ci95'][0]:.3f}, {prim['ci95'][1]:.3f}]"},
               HERE / "coffee_classifier_round2.pt")
    lock.write_text(lock.read_text() + f"finished {datetime.now().isoformat(timespec='seconds')}\n")
    print(f"\nvivo test {'PASSED' if report['passed'] else 'did NOT pass'} the bar written beforehand: {bar}")


if __name__ == "__main__":
    TEST.mkdir(parents=True, exist_ok=True)
    if sys.argv[1:4] == ["public", "probe", "extra"]:
        public_extra_probe()
    elif sys.argv[1:3] == ["public", "onlyfull"]:
        public_only_full()
    elif sys.argv[1:3] == ["public", "probe"]:
        public_probe()
    else:
        {"dev": dev, "models": models, "test": test, "public": public}[sys.argv[1]]()
