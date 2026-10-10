"""Builds one input folder for prepare_round2.py from everything collected in round 2.

Sources:
  * the collection tool's photos, exported from the server and unzipped into <exports>/capture_round2/<day>/...
    together with capture_round2/upload_log.csv. Only the photo currently filed for each phone + tree + leaf is
    used (the log is replayed: later rows win; MOVED / DELETED / REPLACED take a photo out of its leaf), so an
    earlier duplicate of a leaf never enters the dataset.
  * an extra phone that shot with its own camera, outside the tool (round 2: an iPhone 12 mini, on 10-09 partly
    an iPhone XR), sorted by hand into <extra>/<day folder>/<tree>/ (e.g. 10-9-26/a1). Its photos get leaf
    numbers by sequence: in shot-time order they follow the leaves in order, checked against the other phones'
    shot times for the same leaf (the tool's file names carry the UTC shot time). When a tree has one photo fewer
    than leaves, the skipped leaf is the one that makes the times fit best.
  * annotations/round2_exclude.csv (day, uploader, tree, leaf, reason): photos left out by decision.

Output: <out>/<day>/<uploader>/<Arabica|Robusta>/Tree <n>/<file> (the layout prepare_round2.py reads; the phone
comes from each photo's EXIF) and <out>/leaves.csv (day, tree, leaf, phone source, file, shot-time offset).

Usage: python scripts/stage_round2.py <exports dir> <extra dir | -> <out dir>     ("-" = without the extra phone)
"""
import csv
import re
import shutil
import sys
from datetime import datetime, timedelta
from pathlib import Path
from statistics import median

from PIL import Image

HERE = Path(__file__).resolve().parent.parent
EXCLUDE = HERE / "annotations" / "round2_exclude.csv"
VARIETY = {"A": "Arabica", "R": "Robusta"}
EXTRA_DAYS = {"10-9-26": "2026-10-09", "10-10-26": "2026-10-10"}
UTC_OFFSET = timedelta(hours=8)   # the tool names files with the UTC shot time; the phones' clocks are PH time
MAX_OFFSET_MIN = 5                # an extra-phone photo further than this from the others' leaf time is reported


def shot_time(name):
    m = re.search(r"_(\d{8})_(\d{6})", name)
    return datetime.strptime(m[1] + m[2], "%Y%m%d%H%M%S") + UTC_OFFSET if m else None


def current_cells(log):
    """(day, uploader, tree, leaf) -> stored file, by replaying the tool's upload log."""
    cells = {}
    for r in csv.DictReader(open(log, encoding="utf-8")):
        if r.get("duplicate") == "1" or not (r.get("leaf") or "").isdigit() or not r.get("tree"):
            continue
        k = (r.get("day") or r["time"][:10], r["uploader"], r["tree"], int(r["leaf"]))
        if r["verdict"] in ("MOVED", "DELETED", "REPLACED"):
            cells.pop(k, None)
        elif r["verdict"] == "OK":
            cells[k] = r["file"]
    return cells


def exif_time_camera(path):
    ex = Image.open(path).getexif()
    t = ex.get_ifd(0x8769).get(0x9003) or ex.get(0x0132)
    return datetime.strptime(t, "%Y:%m:%d %H:%M:%S"), f"{ex.get(0x010F, '')} {ex.get(0x0110, '')}".strip()


def main(exports, extra, out):
    if out.exists():
        sys.exit(f"{out} exists: write to a fresh folder")
    # round-2 days only, and only those whose photos are in the export (a day not exported yet is skipped, not an error)
    present = {d.name for d in (exports / "capture_round2").iterdir() if d.is_dir()} & set(EXTRA_DAYS.values())
    cells = {k: v for k, v in current_cells(exports / "capture_round2" / "upload_log.csv").items() if k[0] in present}
    print(f"days: {sorted(present)}")
    excluded = set()
    if EXCLUDE.exists():
        for r in csv.DictReader(open(EXCLUDE, encoding="utf-8")):
            excluded |= {k for k in cells if k[0] == r["day"] and k[1].startswith(r["uploader"]) and k[2] == r["tree"] and k[3] == int(r["leaf"])}
    rows = []
    for (day, uploader, tree, leaf), rel in sorted(cells.items()):
        if tree[0] not in VARIETY or (day, uploader, tree, leaf) in excluded:
            continue
        src = exports / rel
        if not src.is_file():
            sys.exit(f"missing exported photo: {src}")
        dest = out / day / uploader / VARIETY[tree[0]] / f"Tree {tree[1:]}" / src.name
        dest.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(src, dest)
        rows.append({"day": day, "tree": tree, "leaf": leaf, "source": "tool", "uploader": uploader, "file": dest.relative_to(out).as_posix(), "offset_min": ""})
    print(f"tool photos: {len(rows)} ({len(excluded)} excluded by decision)")

    # extra phone: leaf numbers by sequence, checked against the tool phones' shot times
    n_extra, worst = 0, 0.0
    for folder, day in EXTRA_DAYS.items():
        if extra is None:
            break
        if day not in present:
            print(f"  {folder}: skipped (no tool photos of {day} in the export yet)"); continue
        for tdir in sorted((extra / folder).iterdir()):
            tree = tdir.name.upper()
            times = {}
            for (d, u, t, l), rel in cells.items():
                st = shot_time(rel)
                if d == day and t == tree and st:
                    times.setdefault(l, []).append(st.timestamp())
            leaves = sorted(times); med = {l: median(times[l]) for l in leaves}
            photos = sorted((exif_time_camera(f) + (f,) for f in tdir.iterdir() if f.is_file()), key=lambda x: x[0])
            if len(photos) == len(leaves):
                seq = leaves
            elif len(photos) == len(leaves) - 1:   # one leaf skipped: the skip that fits the times best
                seq = min(([l for l in leaves if l != s] for s in leaves),
                          key=lambda ls: sum(abs(p[0].timestamp() - med[l]) for p, l in zip(photos, ls)))
            else:
                sys.exit(f"{folder}/{tdir.name}: {len(photos)} photos for {len(leaves)} leaves -- sort by hand first")
            for (t, cam, f), leaf in zip(photos, seq):
                off = (t.timestamp() - med[leaf]) / 60
                worst = max(worst, abs(off))
                if abs(off) > MAX_OFFSET_MIN:
                    print(f"  WARNING {folder}/{tdir.name}/{f.name}: {off:+.1f} min from the other phones' leaf {leaf}")
                label = cam.replace("Apple ", "")
                dest = out / day / f"Extra ({label})" / VARIETY[tree[0]] / f"Tree {tree[1:]}" / f"{tree}_L{leaf:02d}_{f.stem}{f.suffix.lower()}"
                dest.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(f, dest)
                rows.append({"day": day, "tree": tree, "leaf": leaf, "source": "extra", "uploader": f"Extra ({label})",
                             "file": dest.relative_to(out).as_posix(), "offset_min": f"{off:.2f}"})
                n_extra += 1
            skipped = [l for l in leaves if l not in seq]
            if skipped:
                print(f"  {day} {tree}: extra phone has no photo of leaf {skipped}")
    print(f"extra phone photos: {n_extra} (largest shot-time offset {worst:.1f} min)")
    with open(out / "leaves.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    print(f"{len(rows)} photos staged in {out}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), None if sys.argv[2] == "-" else Path(sys.argv[2]), Path(sys.argv[3]))
