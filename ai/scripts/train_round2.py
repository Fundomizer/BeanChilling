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
HYPOTHESIS = sys.argv[2] if sys.argv[1:2] == ["dev"] and sys.argv[2:3] and sys.argv[2] in HYPOTHESES else None
if HYPOTHESIS:
    OUT = OUT.with_name(OUT.name + "_" + HYPOTHESIS)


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
    {"dev": dev, "models": models, "test": test}[sys.argv[1]]()
