"""Builds data_round2/ from the next photo round (same session, same leaves on every
training phone, trees split between training and the vivo final test).

The folder layout is not fixed in advance, so only variety and tree are read from
folder names; everything else comes from the photo itself:
  * phone     EXIF make + model (never a folder name)
  * captured  EXIF date/time taken
  * variety   a folder named Arabica / Robusta (any case); otherwise "unlabelled"
  * tree      a folder named like "Tree 3", "tree-03", "T3" (-> tree "3"); a tree is
              identified by (variety folder, tree number), so the same tree filed
              under several phone folders is one tree
  * GPS       whether the photo carries a position (location tag on)
Varieties of unlabelled trees come from annotations/round2_trees.csv (tree,variety,sure):
the adviser's identification, written down before any test. A template listing every
unlabelled tree is written the first time. Trees not marked sure are left out.

Same conversion as prepare_field_days.py (decode, EXIF-orient, downscale to a 1024 px
short side, re-encode, EXIF stripped), so file format and resolution can't be shortcuts.
Exact duplicates are dropped.

Role: photos from a vivo phone are the final test set ("test"), all others "train".
Checks, printed and saved to data_round2/report.json:
  * a tree photographed by vivo AND a training phone: its training photos are dropped,
    because test trees must never be seen in training (ERROR)
  * photos whose tree could not be read from the path (WARNING, listed)
  * photos per phone x variety, trees per variety and role
  * dates per phone x variety (both varieties should share every date)
  * photos without GPS

Usage: python scripts/prepare_round2.py "<folder with the new photos>" [out_dir_name]
Writes <out_dir>/<phone>/<file>.jpg and <out_dir>/manifest.csv (out_dir default data_round2).
Write to a fresh folder each time (an existing one is refused).
"""
import csv
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

from PIL import Image

from prepare_field_days import convert  # noqa: E402  (registers the HEIC opener too)

HERE = Path(__file__).resolve().parent.parent
TREES_CSV = HERE / "annotations" / "round2_trees.csv"
EXTS = {".jpg", ".jpeg", ".png", ".heic", ".heif"}
UPLOADER = re.compile(r"^.+ \((.+)\)$")   # capture app folder "<Name> (<Phone>)" -> the phone
TREE_PART = re.compile(r"^(?:tree|t)\s*[-_#]?\s*0*(\d+[a-z]?)\b", re.IGNORECASE)
VARIETIES = ("arabica", "robusta")


def phone_short(camera):
    c = camera.lower()
    if c.startswith("apple iphone "):
        return c.removeprefix("apple iphone ").replace(" ", "")
    return re.sub(r"[^a-z0-9]+", "_", c).strip("_") or "unknown"


def exif_info(path):
    with Image.open(path) as im:
        ex = im.getexif()
        make, model = str(ex.get(271, "")).strip(), str(ex.get(272, "")).strip()
        camera = model if model.lower().startswith(make.lower()) else f"{make} {model}".strip()  # "vivo vivo V40"
        taken = ex.get_ifd(0x8769).get(36867) or ex.get(306) or ""
        gps = bool(ex.get_ifd(0x8825))
    return camera, taken, gps


def path_labels(rel: Path):
    """(variety folder or 'unlabelled', tree number or None) from the folders above the photo."""
    # Closest folder to the photo first: an uploader folder like "T1 (Lenovo)" above "Tree 3" must not win.
    parts = [p.strip() for p in reversed(rel.parts[:-1])]
    variety = next((v for p in parts for v in VARIETIES if p.lower() == v), "unlabelled")
    tree = next((m.group(1).lower() for p in parts if (m := TREE_PART.match(p))), None)
    return variety, tree


def load_trees():
    if not TREES_CSV.exists():
        return None
    return {r["tree"]: r for r in csv.DictReader(open(TREES_CSV, encoding="utf-8"))}


def main():
    src_root = Path(sys.argv[1])
    out_dir = HERE / (sys.argv[2] if len(sys.argv) > 2 else "data_round2")
    if out_dir.exists():
        sys.exit(f"{out_dir} already exists: write to a fresh folder (re-running into one leaves stale copies)")
    photos = sorted(p for p in src_root.rglob("*") if p.is_file() and p.suffix.lower() in EXTS)
    print(f"{len(photos)} photos under {src_root}")

    rows, seen, problems = [], {}, defaultdict(list)
    for p in photos:
        rel = p.relative_to(src_root)
        digest = hashlib.md5(p.read_bytes()).hexdigest()
        if digest in seen:
            problems["exact duplicate (dropped)"].append(f"{rel} = {seen[digest]}")
            continue
        seen[digest] = rel.as_posix()
        camera, taken, gps = exif_info(p)
        camera_source = "exif"
        if not camera:   # e.g. a phone/browser that strips EXIF: fall back to the capture app's "<Name> (<Phone>)" folder
            label = next((m.group(1) for part in rel.parts[:-1] if (m := UPLOADER.match(part))), "")
            if label:   # named like the app shows it ("iPhone 15"); EXIF says "Apple iPhone 15": same phone, same name
                camera, camera_source = ("Apple " + label if label.lower().startswith("iphone") else label), "upload folder"
                problems["phone taken from the upload folder (no EXIF camera)"].append(rel.as_posix())
        if not taken:   # no EXIF date: the capture app's day folder (YYYY-MM-DD) is the session day
            day = next((part for part in rel.parts[:-1] if re.match(r"^\d{4}-\d{2}-\d{2}$", part)), "")
            taken = day.replace("-", ":") + " 00:00:00" if day else ""
        variety_path, tree = path_labels(rel)
        if tree is None:
            problems["tree not found in folder names"].append(rel.as_posix())
        phone = phone_short(camera)
        rows.append({"source": rel.as_posix(), "camera": camera, "camera_source": camera_source, "phone": phone,
                     "role": "test" if camera.lower().startswith("vivo") else "train",
                     "variety_path": variety_path, "tree": f"{variety_path}/{tree}" if tree else "",
                     "captured": taken, "date": taken[:10].replace(":", "-"), "gps": int(gps), "md5": digest})

    # Varieties: folder names for labelled trees, the adviser's sheet for unlabelled ones.
    unlabelled = sorted({r["tree"] for r in rows if r["variety_path"] == "unlabelled" and r["tree"]})
    sheet = load_trees()
    if unlabelled and sheet is None:
        TREES_CSV.parent.mkdir(parents=True, exist_ok=True)
        with open(TREES_CSV, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=["tree", "variety", "sure", "notes"])
            w.writeheader()
            w.writerows({"tree": t, "variety": "", "sure": "", "notes": ""} for t in unlabelled)
        sys.exit(f"{len(unlabelled)} unlabelled trees: fill in {TREES_CSV} (variety = arabica/robusta, "
                 f"sure = yes/no) from the adviser's written identification, then re-run")
    for r in rows:
        if r["variety_path"] != "unlabelled":
            r["variety"] = r["variety_path"]
            continue
        s = (sheet or {}).get(r["tree"])
        ok = s and s["variety"].strip().lower() in VARIETIES and s["sure"].strip().lower() in ("yes", "y", "1", "true")
        r["variety"] = s["variety"].strip().lower() if ok else ""
        if not ok:
            problems["unlabelled tree without a sure variety (left out)"].append(r["source"])

    # Test trees must never be seen in training.
    test_trees = {r["tree"] for r in rows if r["role"] == "test" and r["tree"]}
    for r in rows:
        if r["role"] == "train" and r["tree"] in test_trees:
            problems["ERROR training photo of a vivo test tree (dropped)"].append(r["source"])
            r["variety"] = ""
    rows = [r for r in rows if r["variety"]]

    out_dir.mkdir(parents=True)
    for r in rows:
        out = out_dir / r["phone"] / f'{Path(r["source"]).stem}.jpg'
        if out.exists():
            out = out.with_name(f'{out.stem}_{r["md5"][:6]}.jpg')
        _, (w, h) = convert(src_root / r["source"], out)
        r["file"] = out.relative_to(out_dir).as_posix()
        r["source_width"], r["source_height"] = w, h
    fields = ["file", "source", "phone", "camera", "camera_source", "role", "variety", "tree", "variety_path", "captured", "date",
              "gps", "source_width", "source_height", "md5"]
    with open(out_dir / "manifest.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows({k: r[k] for k in fields} for r in rows)

    # Report
    by_pv = Counter((r["role"], r["phone"], r["variety"]) for r in rows)
    trees = defaultdict(set)
    for r in rows:
        trees[(r["role"], r["variety"])].add(r["tree"])
    dates = defaultdict(set)
    for r in rows:
        dates[(r["phone"], r["variety"])].add(r["date"])
    one_sided = sorted({f'{ph} {d}' for (ph, v), ds in dates.items() for d in ds
                        if d not in dates.get((ph, "robusta" if v == "arabica" else "arabica"), set())})
    report = {
        "photos_kept": len(rows),
        "photos_per_role_phone_variety": {" ".join(k): n for k, n in sorted(by_pv.items())},
        "trees_per_role_variety": {" ".join(k): len(v) for k, v in sorted(trees.items())},
        "phone_dates_with_only_one_variety": one_sided,
        "photos_without_gps": sum(not r["gps"] for r in rows),
        "problems": {k: v for k, v in problems.items()},
    }
    json.dump(report, open(out_dir / "report.json", "w", encoding="utf-8"), indent=1)
    print(f"\nwrote {len(rows)} photos + manifest.csv to {out_dir}")
    for k, n in report["photos_per_role_phone_variety"].items():
        print(f"  {k:<40} {n}")
    print("trees:", report["trees_per_role_variety"])
    print("phone+date with only one variety (day shortcut risk):", one_sided or "none")
    print("photos without GPS:", report["photos_without_gps"])
    for k, v in problems.items():
        print(f"{k}: {len(v)}" + "".join(f"\n    {x}" for x in v[:10]) + ("\n    ..." if len(v) > 10 else ""))


if __name__ == "__main__":
    main()
