"""H-002: every way of labelling the ten round-2 trees, scored the same way -- which grouping fits the photos best?

H-001 tried two relabellings chosen from X-001's five single-pair swaps. This tries them all. The vivo photos are
never loaded (role == "train" only).

Design (fixed for every labelling, so the scores are comparable):
  * splits do not depend on the labels: each tree is held out in turn AND a phone is held out -- train on the other 9
    trees' photos from the other 3 phones, test on the held-out tree's photos from the held-out phone (10 x 4 = 40).
  * model: frozen features of the leaf crops (box + 8%, gray-world + CLAHE) + the logistic probe (pp.clf), for
    ResNet-18 (the paper's model) and DINOv2-B/14 (M-001's strongest at seeing the leaf) as a second opinion.
  * score: balanced accuracy over all 40 test sets' predictions pooled.
  * labellings: every split of the 10 trees into two groups of 3 to 7 trees (smaller groups leave a training set
    with one class when a tree of the small group is held out).

Two limits, known before running:
  1. Swapping every label gives the same score (the probe is symmetric), so the search finds which trees GROUP
     together, never which group is Arabica. Direction: the group holding more officially-Arabica trees is called
     Arabica (a 5-5 split with the official labels' halves exactly swapped would be undecidable).
  2. The best of ~500 groupings looks good by chance and can follow light, day or phone instead of the variety.

Decided 2026-10-27, BEFORE running. A relabelling is a CREDIBLE candidate only if all hold:
  (a) it is the top grouping under BOTH ResNet-18 and DINOv2-B;
  (b) it beats the official labels by >= 0.10 under both;
  (c) it changes at most 2 trees' labels;
  (d) it does not simply split the trees by shooting day (10-09: trees 1-2; 10-10: trees 3-5).
Otherwise no relabelling is supported and the official labels stay. Even a credible candidate is a hypothesis: only
the vivo test (trees labelled independently by the adviser) or the farm can confirm it, and the official labels
are never changed by this script.

  python scripts/label_search.py    -> experiments/label_search/results.json
"""
import itertools
import json
import sys
import time
from pathlib import Path

import numpy as np
import torch

sys.argv = sys.argv[:1] + ["dev"]   # train_round2 reads its mode from the command line
import crop_probe as cp
import model_probe as mp
import preprocess_probe as pp
import train_round2 as t

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "experiments" / "label_search"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    new = [r for r in t.new_rows()[0] if r["role"] == "train"]   # vivo never loaded
    assert all(r["role"] == "train" for r in new)
    trees = sorted({r["tree"] for r in new}, key=lambda s: (int(s.split("/")[1]), s))
    official = {tr: tr.split("/")[0] for tr in trees}
    day = {r["tree"]: r["date"] for r in new}
    tree = np.array([r["tree"] for r in new])
    phone = np.array([r["phone"] for r in new])
    phones = sorted(set(phone))
    splits = [((tree == tr) & (phone == h), (tree != tr) & (phone != h)) for tr in trees for h in phones]
    splits = [(te, tr) for te, tr in splits if te.sum()]

    norm = pp.compose(pp.gray_world, pp.clahe)
    crops = []
    for r in new:
        x, reg = cp.leaf_crop(r["path"], r["box"])
        crops.append(cp.leaf_only(norm, reg)(x))
    crops = np.stack(crops).astype(np.float32)

    # every grouping once (a labelling and its complement score the same): Robusta-side sizes 3..7, first tree fixed
    groupings = [set(c) for k in range(3, 8) for c in itertools.combinations(trees, k) if trees[0] not in c]
    print(f"{len(new)} photos, {len(trees)} trees, {len(splits)} splits, {len(groupings)} groupings", flush=True)

    def orient(rob):
        """Robusta side of a grouping: the side with fewer officially-Arabica trees."""
        other = set(trees) - rob
        a_in = sum(official[x] == "arabica" for x in rob)
        a_out = sum(official[x] == "arabica" for x in other)
        return rob if a_in < a_out else other if a_out < a_in else None

    out = {"trees": trees, "n_photos": len(new), "n_splits": len(splits), "backbones": {}}
    for bb in ("resnet18", "dinov2_b14"):
        m, nrm, _ = mp.load(bb)
        E = mp.embed(m.eval().to(mp.DEV), nrm, crops)
        del m
        torch.cuda.empty_cache()
        res = []
        for g in groupings:
            y = np.array([int(x in g) for x in tree])
            pred = np.empty(len(new), int)
            for te, tr in splits:
                pred[te] = pp.clf().fit(E[tr], y[tr]).predict(E[te])
            covered = np.zeros(len(new), bool)
            for te, _ in splits:
                covered |= te
            rob = orient(g)
            res.append({"robusta": sorted(rob) if rob else None, "group": sorted(g),
                        "bacc": pp.bal_acc(pred[covered], y[covered]),
                        "flips": sum((x in rob) != (official[x] == "robusta") for x in trees) if rob else None})
        res.sort(key=lambda r: -r["bacc"])
        off = [r for r in res if r["robusta"] and r["flips"] == 0][0]
        rank = res.index(off) + 1
        out["backbones"][bb] = {"ranked": res, "official": off["bacc"], "official_rank": rank}
        print(f"{bb}: official labels {off['bacc']:.3f} (rank {rank} of {len(res)}); top 8:", flush=True)
        for r in res[:8]:
            print(f"   {r['bacc']:.3f}  flips {r['flips']}  Robusta side {r['robusta'] or ('undecidable ' + str(r['group']))}")

    top = {bb: d["ranked"][0] for bb, d in out["backbones"].items()}
    same_top = top["resnet18"]["group"] == top["dinov2_b14"]["group"]
    best = top["resnet18"]
    day_split = {frozenset(x for x in trees if day[x] == d) for d in set(day.values())}
    checks = {"a_top_under_both": same_top,
              "b_beats_official_by_0.10": all(top[bb]["bacc"] >= out["backbones"][bb]["official"] + 0.10 for bb in top),
              "c_at_most_2_flips": best["flips"] is not None and best["flips"] <= 2,
              "d_not_the_day_split": frozenset(best["group"]) not in day_split and frozenset(set(trees) - set(best["group"])) not in day_split}
    out.update(checks=checks, credible=bool(all(checks.values())), candidate=best, total_seconds=round(time.time() - t0))
    print(f"pre-declared checks {checks} -> "
          f"{'CREDIBLE candidate: Robusta = ' + str(best['robusta']) if out['credible'] else 'no relabelling supported; official labels stay'}")
    json.dump(out, open(OUT / "results.json", "w"), indent=1)


if __name__ == "__main__":
    main()
