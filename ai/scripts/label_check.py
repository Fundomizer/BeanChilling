"""Why round 2 scored below chance, and whether tree labels are wrong (X-001), plus a check of the September labels (X-002).

Run after `train_round2.py dev` (R-001) scored 0.444 on unseen trees, below a coin flip. All checks use the quick
screen used throughout (frozen features from the leaf crop with gray-world + CLAHE, logistic regression on top, which
is the same model as the head-only training recipe), on the round-2 training-phone photos (vivo never loaded).

X-001, round 2
  fit        training accuracy; variety with trees seen in training (photos mixed) vs whole trees held out; how well the
             features tell the TREE (10-way) and the PHONE (4-way) apart.
  null       leave-one-tree-out with the real labels vs every other way of calling 5 of the 10 trees "Robusta" (125
             fake splits): is the real score just "no signal", or worse than that?
  times      shooting time per tree (trees were shot in Arabica/Robusta pairs, back to back).
  pairs      leave-one-PAIR-out (A_k + R_k held out together, so no tree's partner is in training); also without
             colour correction.
  swaps      each pair's labels swapped in turn: do the OTHER pairs score better?
  per_tree   share of each tree's photos called its labelled variety by a model that saw neither it nor its partner,
             as labelled and with pair 3 swapped.
  reg        regularisation sweep (simpler model -> less overfitting?), dev design.
  curve      training on 1-4 pairs, testing on an unseen pair + unseen phone, for the real labels and the H-001 swaps;
             ResNet-18 and DINOv2 ViT-B/14 features.
X-002, September photos (no tree IDs)
  matcher    DINOv2-B tree matcher trained on round 2; validated on an unseen phone, and on an unseen phone + unseen
             leaves (odd/even leaf numbers); where its errors go (pair partner / same day / other day).
  sessions   each old photo mapped to its closest round-2 tree; per session, the share mapped to the labelled variety.
  screen     corrections to the old labels, judged by round-2 held-out trees in the dev "new + old" design (held-out
             phone's old photos excluded): drop / relabel photos mapped to an opposite-variety tree (the matcher only
             knows each split's training trees, so no test tree's label can leak), flip / drop one session at a time.

Usage: python scripts/label_check.py   (writes experiments/label_check/results.json)
"""
import csv
import itertools
import json
import re
import sys
import time
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

sys.argv = sys.argv[:1] + ["dev"]   # train_round2 reads its mode from the command line
import crop_probe as cp  # noqa: E402
import model_probe as mp  # noqa: E402
import preprocess_probe as pp  # noqa: E402
import train_round2 as t  # noqa: E402

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "label_check"
LEAVES = HERE / "capture_round2_export" / "stage" / "leaves.csv"   # stage_round2.py: leaf number per photo
LABELS = {"real": {}, **t.HYPOTHESES}
ba = pp.bal_acc


def crops(rows, norm=True):
    c, regions = zip(*(cp.leaf_crop(r["path"], r["box"]) for r in rows))
    fn = pp.compose(pp.gray_world, pp.clahe) if norm else (lambda x: x)
    return np.stack([cp.leaf_only(fn, reg)(x) for x, reg in zip(c, regions)]).astype(np.float32)


def features(name, imgs):
    m, nrm, _ = mp.load(name)
    return mp.embed(m.eval().to(mp.DEV), nrm, imgs)


def labels(rows, rel):
    return np.array([int(rel.get(r["tree"], r["variety"]) == "robusta") for r in rows])


def cv5(E, lab):
    s = []
    for tr, te in StratifiedKFold(5, shuffle=True, random_state=0).split(E, lab):
        p = pp.clf().fit(E[tr], lab[tr]).predict(E[te])
        s.append(ba(p, lab[te]) if lab.max() == 1 else float(np.mean(p == lab[te])))
    return float(np.mean(s))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    res = {}
    new, _ = t.new_rows()
    new = [r for r in new if r["role"] == "train"]
    imgs = crops(new)
    E = features("resnet18", imgs)
    D = features("dinov2_b14", imgs)
    y = labels(new, {})
    tree = np.array([r["tree"] for r in new]); phone = np.array([r["phone"] for r in new])
    pair = np.array([r["tree"].split("/")[1] for r in new]); trees, pairs = sorted(set(tree)), sorted(set(pair))
    short = lambda tr: tr[0].upper() + tr.split("/")[1]
    print(f"{len(new)} round-2 photos, {len(trees)} trees, phones {sorted(set(phone))}")

    # fit ------------------------------------------------------------------------------------------------
    fold = t.tree_folds(new); f = np.array([fold[x] for x in tree])
    held = [ba(pp.clf().fit(E[f != k], y[f != k]).predict(E[f == k]), y[f == k]) for k in range(3)]
    res["fit"] = {"train_accuracy": ba(pp.clf().fit(E, y).predict(E), y), "trees_seen": cv5(E, y), "trees_unseen": float(np.mean(held)),
                  "which_tree": cv5(E, np.unique(tree, return_inverse=True)[1]),
                  "which_phone": cv5(E, np.unique(phone, return_inverse=True)[1])}
    print("fit", {k: round(v, 3) for k, v in res["fit"].items()})

    # null -----------------------------------------------------------------------------------------------
    def loto(lab):
        yy = np.array([int(lab[x]) for x in tree]); p = np.empty_like(yy)
        for tr in trees:
            te = tree == tr; p[te] = pp.clf().fit(E[~te], yy[~te]).predict(E[te])
        return ba(p, yy)
    real = {tr: tr.startswith("robusta") for tr in trees}
    real_set = {x for x in trees if real[x]}
    fake = [loto({tr: tr in c for tr in trees}) for c in itertools.combinations(trees, 5)
            if trees[0] in c and set(c) not in (real_set, set(trees) - real_set)]
    r_ = loto(real)
    res["null"] = {"real": r_, "fake_mean": float(np.mean(fake)), "fake_p5": float(np.percentile(fake, 5)),
                   "fake_p95": float(np.percentile(fake, 95)), "n_fake": len(fake), "real_beats_share": float(np.mean(np.array(fake) < r_))}
    print("null", {k: round(v, 3) for k, v in res["null"].items()})

    # times ----------------------------------------------------------------------------------------------
    times = defaultdict(list)
    for r in new:
        m = re.search(r"_(\d{8})_(\d{6})", r["file"])
        if m:
            times[r["tree"]].append((m[1], m[2]))
    ph = lambda s: f"{(int(s[:2]) + 8) % 24:02d}:{s[2:4]}"   # file names carry UTC; PH = +8
    res["times"] = sorted(({"tree": short(k), "day": f"{v[0][0][:4]}-{v[0][0][4:6]}-{v[0][0][6:]}", "from": ph(min(v)[1]),
                            "to": ph(max(v)[1]), "photos": len(v)} for k, v in times.items()), key=lambda d: (d["day"], d["from"]))

    # pairs ----------------------------------------------------------------------------------------------
    def lopair(F, yy):
        p = np.empty_like(yy); per = {}
        for k in pairs:
            te = pair == k; p[te] = pp.clf().fit(F[~te], yy[~te]).predict(F[te]); per[k] = ba(p[te], yy[te])
        return ba(p, yy), per
    a, per = lopair(E, y)
    E_raw = features("resnet18", crops(new, norm=False))
    a_raw, per_raw = lopair(E_raw, y)
    res["pairs"] = {"all": a, "per_pair": per, "no_colour_correction": a_raw, "per_pair_no_colour_correction": per_raw}
    print("pairs", round(a, 3), {k: round(v, 2) for k, v in per.items()}, "raw", round(a_raw, 3))

    # swaps ----------------------------------------------------------------------------------------------
    res["swaps"] = {}
    for s in pairs:
        yy = y.copy(); yy[pair == s] = 1 - yy[pair == s]
        _, p2 = lopair(E, yy)
        res["swaps"][s] = {"per_pair": p2, "others_mean": float(np.mean([p2[k] for k in pairs if k != s])),
                           "others_mean_as_labelled": float(np.mean([per[k] for k in pairs if k != s]))}
        print(f"swap pair {s}: others {res['swaps'][s]['others_mean']:.3f} (was {res['swaps'][s]['others_mean_as_labelled']:.3f})")

    # per_tree -------------------------------------------------------------------------------------------
    res["per_tree"] = {}
    for name, rel in (("as labelled", {}), ("pair 3 swapped", t.HYPOTHESES["swap3"])):
        yy = labels(new, rel); out = {}
        for tr in trees:
            te = tree == tr; trn = pair != tr.split("/")[1]
            out[short(tr)] = float(np.mean(pp.clf().fit(E[trn], yy[trn]).predict(E[te]) == yy[te]))
        res["per_tree"][name] = out
        print(name, {k: round(v, 2) for k, v in out.items()})

    # reg ------------------------------------------------------------------------------------------------
    res["reg"] = []
    for C in (100, 1, 0.1, 0.01, 0.001, 0.0001):
        mk = lambda: make_pipeline(StandardScaler(), LogisticRegression(C=C, max_iter=3000, class_weight="balanced"))
        tr_s, te_s = [], []
        for k in range(3):
            for h in sorted(set(phone)):
                te, tr = (f == k) & (phone == h), (f != k) & (phone != h)
                c = mk().fit(E[tr], y[tr]); tr_s.append(ba(c.predict(E[tr]), y[tr])); te_s.append(ba(c.predict(E[te]), y[te]))
        res["reg"].append({"C": C, "training_photos": float(np.mean(tr_s)), "unseen": float(np.mean(te_s))})
    print("reg", [(r["C"], round(r["training_photos"], 3), round(r["unseen"], 3)) for r in res["reg"]])

    # curve ----------------------------------------------------------------------------------------------
    res["curve"] = {}
    for lname, rel in LABELS.items():
        yy = labels(new, rel)
        for fname, F in (("resnet18", E), ("dinov2_b14", D)):
            line = {}
            for nt in (1, 2, 3, 4):
                s = []
                for k in pairs:
                    for combo in itertools.combinations([p for p in pairs if p != k], nt):
                        for h in sorted(set(phone)):
                            tr = np.isin(pair, combo) & (phone != h); te = (pair == k) & (phone == h)
                            if len(np.unique(yy[tr])) == 2 and len(np.unique(yy[te])) == 2:
                                s.append(ba(pp.clf().fit(F[tr], yy[tr]).predict(F[te]), yy[te]))
                line[nt * 2] = float(np.mean(s))
            res["curve"][f"{lname} {fname}"] = line
            print("curve", lname, fname, {k: round(v, 3) for k, v in line.items()})

    # X-002 matcher --------------------------------------------------------------------------------------
    leaf = {r["file"]: int(r["leaf"]) for r in csv.DictReader(open(LEAVES, encoding="utf-8"))}
    L = np.array([leaf[r["source"]] for r in new])
    names, ti = np.unique(tree, return_inverse=True)
    unseen_phone = [float(np.mean(pp.clf().fit(D[phone != h], ti[phone != h]).predict(D[phone == h]) == ti[phone == h]))
                    for h in sorted(set(phone))]
    strict, err = [], Counter()
    for h in sorted(set(phone)):
        for par in (0, 1):
            tr = (phone != h) & (L % 2 == par); te = (phone == h) & (L % 2 != par)
            p = pp.clf().fit(D[tr], ti[tr]).predict(D[te]); strict.append(float(np.mean(p == ti[te])))
            for a_, b_ in zip(ti[te], p):
                if a_ != b_:
                    A, B = names[a_].split("/")[1], names[b_].split("/")[1]
                    err["pair partner" if A == B else "same day" if (A in "12") == (B in "12") else "other day"] += 1
    res["matcher"] = {"unseen_phone": float(np.mean(unseen_phone)), "unseen_phone_and_leaves": float(np.mean(strict)),
                      "errors": dict(err)}
    print("matcher", res["matcher"])

    # X-002 sessions + screen ----------------------------------------------------------------------------
    old_all, _ = cp.attach_boxes(pp.load_rows())
    Do_all = features("dinov2_b14", crops(old_all))
    best = pp.clf().fit(D, ti).predict_proba(Do_all)
    by = defaultdict(list)
    for r, pr in zip(old_all, best):
        by[(r["session"], r["class"])].append((names[pr.argmax()], float(pr.max())))
    res["sessions"] = [{"session": s, "label": cl, "photos": len(v), "same_variety": float(np.mean([n.startswith(cl) for n, _ in v])),
                        "matched": dict(sorted(Counter(short(n) for n, _ in v).items()))} for (s, cl), v in sorted(by.items())]
    old = t.old_rows()   # the training-phone old photos dev adds (XR / 12 mini / 15)
    key = lambda r: (r["day"], r["class"], r["file"])
    pos = {key(r): i for i, r in enumerate(old_all)}
    Do = Do_all[[pos[key(r)] for r in old]]
    Eo = features("resnet18", crops(old))
    n = len(new)
    yold0 = np.array([int(r["class"] == "robusta") for r in old])
    ph_new = np.array([p.lower() for p in phone]); ph_old = np.array([r["phone"].lower() for r in old])
    sess = np.array([r["session"] for r in old]); sessions = sorted(set(sess))
    res["screen"] = {}
    for lname, rel in LABELS.items():
        yn = labels(new, rel)
        fl = t.tree_folds([dict(r, **{"class": rel.get(r["tree"], r["variety"])}) for r in new]); fk = np.array([fl[x] for x in tree])
        variants = ["new only", "new + old (as labelled)", "drop mismatches", "relabel mismatches"] + \
                   [f"{v} session {s}" for s in sessions for v in ("flip", "drop")]
        sc = {v: [] for v in variants}; nmis = []
        for k in range(3):
            for h in sorted(set(ph_new)):
                te = (fk == k) & (ph_new == h); trn = (fk != k) & (ph_new != h)
                if not te.sum() or len(np.unique(yn[te])) < 2:
                    continue
                nm, tix = np.unique(tree[trn], return_inverse=True)   # matcher knows the training trees only
                P = pp.clf().fit(D[trn], tix).predict_proba(Do)
                mv = np.array([int(rel.get(nm[b], nm[b].split("/")[0]) == "robusta") for b in P.argmax(1)])
                mis = (mv != yold0) & (P.max(1) >= 0.5); nmis.append(int(mis.sum()))
                keep = ph_old != h
                def fit(yo, kp):
                    X = np.concatenate([E[trn], Eo[kp]]); yy = np.concatenate([yn[trn], yo[kp]])
                    return ba(pp.clf().fit(X, yy).predict(E[te]), yn[te])
                sc["new only"].append(fit(yold0, np.zeros(len(old), bool)))
                sc["new + old (as labelled)"].append(fit(yold0, keep))
                sc["drop mismatches"].append(fit(yold0, keep & ~mis))
                sc["relabel mismatches"].append(fit(np.where(mis, mv, yold0), keep))
                for s in sessions:
                    sel = sess == s
                    sc[f"flip session {s}"].append(fit(np.where(sel, 1 - yold0, yold0), keep))
                    sc[f"drop session {s}"].append(fit(yold0, keep & ~sel))
        res["screen"][lname] = {"scores": {v: float(np.mean(s)) for v, s in sc.items()}, "mismatches_per_split": [min(nmis), max(nmis)]}
        base = res["screen"][lname]["scores"]["new + old (as labelled)"]
        print("screen", lname, {v: f"{s:+.3f}" for v, s in ((v, np.mean(s) - base) for v, s in sc.items())})

    res["total_seconds"] = round(time.time() - t0)
    json.dump(res, open(OUT / "results.json", "w", encoding="utf-8"), indent=1)
    print(f"done in {res['total_seconds']} s -> {OUT / 'results.json'}")


if __name__ == "__main__":
    main()
