"""Splits round 2's leaf boxes into auto-accepted and to-be-checked-by-a-person.

Reads data_round2/manifest.csv and the detector's boxes (annotations/leaf_boxes_round2_pre.csv, with confidence,
from `leaf_detector.py prebox`). A person checks (box_leaves.py round2 then shows only these):
  * every photo the detector found no leaf in, or found one with confidence below MIN_CONF;
  * every photo from the extra phone (shot outside the collection tool, so never checked on the phone).
All other boxes are written to annotations/leaf_boxes_round2.csv as accepted ("from_detector" = 1). Boxes a person
already saved there are never overwritten, and are not listed for checking again. Earlier testing: detector boxes train as well as hand boxes (T-008:
0.547 vs 0.549 on unseen phones).

Usage: python scripts/round2_review.py [--all]     (--all: the dataset with the extra phone, see round2_set.py)
"""
import csv
from datetime import datetime

import round2_set as r2

MANIFEST = r2.DATA / "manifest.csv"
PRE, BOXES, REVIEW = r2.PRE, r2.BOXES, r2.REVIEW
FLAGS = ("tip_cut", "base_cut", "object_in_box", "wet", "shadow")   # = box_leaves.py
FIELDS = ["photo", "x0", "y0", "x1", "y1", *FLAGS, "status", "saved_at", "from_detector"]
MIN_CONF = 0.5


def main():
    manifest = list(csv.DictReader(open(MANIFEST, encoding="utf-8")))
    pre = {r["photo"]: r for r in csv.DictReader(open(PRE, encoding="utf-8"))}
    saved = {r["photo"]: r for r in csv.DictReader(open(BOXES, encoding="utf-8"))} if BOXES.exists() else {}
    review, auto, already = [], [], 0
    for m in manifest:
        if m["role"] != "train":
            continue   # vivo test photos are boxed separately, at test time
        f, b = m["file"], pre.get(m["file"])
        extra = "/Extra (" in m["source"].replace("\\", "/")
        reason = ("extra phone (outside the tool)" if extra else "") or \
                 ("detector found no leaf" if b is None else f"detector unsure ({float(b['conf']):.2f})" if float(b["conf"]) < MIN_CONF else "")
        if reason and f in saved:
            already += 1   # a person saved this box already (e.g. carried over from the run without the extra phone)
        elif reason:
            review.append({"photo": f, "reason": reason, "phone": m["phone"]})
        elif f not in saved:
            auto.append({"photo": f, **{k: b[k] for k in ("x0", "y0", "x1", "y1")}, **{k: "" for k in FLAGS}, "status": "ok",
                         "saved_at": f"auto {datetime.now():%Y-%m-%d %H:%M} (detector {float(b['conf']):.2f})", "from_detector": "1"})
    rows = list(saved.values()) + auto
    with open(BOXES, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=FIELDS, extrasaction="ignore"); w.writeheader(); w.writerows(rows)
    with open(REVIEW, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=["photo", "reason", "phone"]); w.writeheader(); w.writerows(review)
    by = {}
    for r in review:
        key = r["reason"].split(" (")[0]; by[key] = by.get(key, 0) + 1
    print(f"auto-accepted: {len(auto)} (already saved by a person: {len(saved)}) -> {BOXES.name}")
    print(f"for a person to check: {len(review)} {by} -> {REVIEW.name} (already checked: {already})")


if __name__ == "__main__":
    main()
