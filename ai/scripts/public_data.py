"""Public coffee-leaf photos for E-001 (train_round2.py public): do public photos help the round-2 classifier?

Sources (both CC BY 4.0 on Mendeley Data, downloaded into raw_public/, gitignored). Healthy leaves only: each source
holds one variety, so its disease mix would otherwise stand in for the variety.
  rocole  Robusta, Ecuador, smartphone photos on the plant. Parraga-Alava J., Cusme K., Loor A., Santander E. (2019),
          RoCoLe: A robusta coffee leaf images dataset, Mendeley Data v2, doi:10.17632/c5yvn32dzg.2. 791 healthy.
  peru    Arabica, Saposoa (Peru). Santa Maria Pinedo J. C. (2026), Coffee leaf dataset by phytosanitary class,
          Mendeley Data v2, doi:10.17632/mfpxg4y65r.2. 499 healthy files (folder "Sanas"; one Samsung Galaxy A54).
Not used: JMuBEN2 (Arabica, Kenya; doi:10.17632/tgv3zb82nd.1) -- its 18,983 readable "healthy" images are 128 px
close-ups of the leaf surface (no leaf shape) and only ~12 distinct pictures, each repeated 1,400-1,800 times with
small augmentations. BRACOL (doi:10.17632/yy2k5y8mxg) -- leaf undersides on a white sheet, and its zip is corrupt.

Each photo goes through prepare_field_days.convert (decode, EXIF-orient, 1024 px short side, one JPEG pipeline, EXIF
stripped), as the round-2 photos did. Then:
  * box: RoCoLe -- the bounding box of the dataset's own hand outline (RoCoLE-coco.json). The leaf detector (D-001,
    models/leaf_detector.pt) was meant for both sources, but on RoCoLe it failed its own gate against those outlines
    (2026-10-26: median IoU 0.829 < 0.85, IoU < 0.5 on 21%, no box on 127 of 752), so its IoU is only recorded.
    peru -- a colour-threshold box (the leaves lie on plain paper: the largest green blob), cross-checked against
    the detector (which found no box on 26 of 124 in a first try); every photo where the two disagree (IoU < 0.8)
    is looked at.
    peru's leaves are picked and photographed on white paper, while round-2 and RoCoLe leaves are on the plant: the
    background itself tells peru (= Arabica) apart. Only scoring on round-2 photos keeps that honest (see E-001).
  * upright: 92% of round-2 Arabica and 83% of Robusta leaf boxes are taller than wide; leaf direction must not tell
    the source, and so the variety. A photo whose box is wider than tall is turned 90 degrees (with its box). (RoCoLe
    files are stored sideways with an EXIF rotation; once that is applied only 4 needed turning, peru none.)
  * duplicates (64 px greyscale correlation > 0.98 within a source) are dropped, keeping the first. RoCoLe has 32
    pixel-identical pairs under different names (correlation 1.00; the next closest pairs are ~0.90); peru has none
    (closest 0.96, clearly different leaves -- a 16 px check had wrongly flagged 375 of its 499).

  python scripts/public_data.py    -> data_public/<source>/*.jpg + data_public/manifest.csv

E-001's probe showed the background shortcut: a model trained on these photos alone called 100% of the round-2 photos
Robusta (leaf on the plant = RoCoLe = Robusta; leaf on paper = peru = Arabica). For E-002 every public leaf is cut
out and pasted onto the SAME pool of field backgrounds, so background and pasting artefacts carry no variety:
  * leaf mask: RoCoLe -- its hand outline (polygon); peru -- the colour-threshold blob, holes filled. Edges feathered.
  * background: another RoCoLe photo (upright, whole), chosen at random for every leaf of either source.
  * placement: the leaf (its box + 15%) is scaled so its box is 45-75% of the background's height and put at a random
    place fully inside it. One composite per leaf, seed 0. The new box is where the leaf was put.

  python scripts/public_data.py composite    -> data_public/composite/*.jpg + data_public/manifest_composite.csv

E-003 adds rust-infected leaves, the one disease both sources have (RoCoLe rust levels 1-4: 602; peru "Roya": 500),
through the same steps (duplicates also checked against the source's healthy photos), kept apart from the healthy
files so E-001 / E-002 stay as they were:
  python scripts/public_data.py rust             -> data_public/<source>_rust/ + manifest_rust.csv
  python scripts/public_data.py composite rust   -> data_public/composite_rust/ + manifest_composite_rust.csv (seed 1)
"""
import csv
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import leaf_detector as ld
from prepare_field_days import convert

HERE = Path(__file__).resolve().parent.parent
RAW = HERE / "raw_public"
OUT = HERE / "data_public"
VARIETY = {"rocole": "robusta", "peru": "arabica"}
CONDITIONS = ("healthy", "rust")   # E-003 adds rust: present in both sources (mites only in RoCoLe, leaf spot only in peru)


def raw_files(src, cond):
    return sorted(p for p in (RAW / src / cond).glob("*") if p.suffix.lower() in (".jpg", ".jpeg", ".png"))


def folder(src, cond):
    return src if cond == "healthy" else f"{src}_{cond}"


def manifest(cond, composite=False):
    return OUT / f"manifest{'_composite' if composite else ''}{'' if cond == 'healthy' else '_' + cond}.csv"
DUP_CORR = 0.98
# EXIF orientation -> the transpose exif_transpose applies
ORIENT = {2: Image.FLIP_LEFT_RIGHT, 3: Image.ROTATE_180, 4: Image.FLIP_TOP_BOTTOM, 5: Image.TRANSPOSE,
          6: Image.ROTATE_270, 7: Image.TRANSVERSE, 8: Image.ROTATE_90}


def move_box(box, size, method):
    """A fractional box carried through an image transpose (drawn as a mask, so every method is handled alike)."""
    W, H = size
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).rectangle([box[0] * W, box[1] * H, box[2] * W - 1, box[3] * H - 1], fill=255)
    mask = mask.transpose(method)
    x0, y0, x1, y1 = mask.getbbox()
    return x0 / mask.width, y0 / mask.height, x1 / mask.width, y1 / mask.height


def rocole_outlines():
    """RoCoLe file name -> (hand box as fractions of the stored, un-rotated image, EXIF-free size)."""
    c = json.load(open(RAW / "rocole" / "RoCoLE-coco.json", encoding="utf-8"))
    ann = {a["image_id"]: a for a in c["annotations"]}
    out = {}
    for im in c["images"]:
        x, y, w, h = ann[im["id"]]["bbox"]
        out[im["file_name"].rsplit("-", 1)[-1]] = (x / im["width"], y / im["height"], (x + w) / im["width"],
                                                    (y + h) / im["height"])
    return out


def paper_box(path):
    """Leaf box on plain paper (peru): the largest yellow-to-green blob (hue 25-110 degrees, saturation >= 0.12; the
    white / grey / lavender papers are left out), small gaps closed, as fractions."""
    from scipy import ndimage
    im = Image.open(path).convert("RGB")
    hsv = np.asarray(im.convert("HSV").resize((256, round(256 * im.height / im.width))), np.float32)
    h, s = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255
    mask = ndimage.binary_closing((h >= 25) & (h <= 110) & (s >= 0.12), iterations=2)
    lab, n = ndimage.label(mask)
    if n == 0:
        return None
    ys, xs = np.where(lab == 1 + np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))))
    H, W = lab.shape
    return xs.min() / W, ys.min() / H, (xs.max() + 1) / W, (ys.max() + 1) / H


def signature(path):
    a = np.asarray(Image.open(path).convert("L").resize((64, 64)), np.float32).ravel()
    a -= a.mean()
    return a / (np.linalg.norm(a) + 1e-6)


def main(cond="healthy"):
    outlines = rocole_outlines()
    rows = []
    for src in VARIETY:
        files = raw_files(src, cond)
        print(f"{src}: {len(files)} {cond} photos")
        kept, sigs, dups, unreadable = [], [], 0, 0
        if cond != "healthy":   # duplicates are also looked for among the source's healthy photos
            sigs = [signature(OUT / r["file"]) for r in csv.DictReader(open(manifest("healthy"), encoding="utf-8"))
                    if r["source"] == src and r["status"] == "ok"]
        for f in files:
            dest = OUT / folder(src, cond) / (f.stem.replace(" ", "_").replace("(", "").replace(")", "") + ".jpg")
            try:
                convert(f, dest)
            except OSError:   # a damaged file in the download (one in peru's rust folder)
                unreadable += 1
                continue
            s = signature(dest)
            if sigs and max(np.stack(sigs) @ s) > DUP_CORR:
                dest.unlink()
                dups += 1
                continue
            sigs.append(s)
            kept.append((f, dest))
        boxes = ld.predict_boxes(HERE / "models" / "leaf_detector.pt", [{"path": d} for _, d in kept], with_conf=True)
        for (f, dest), (box, conf) in zip(kept, boxes):
            r = {"file": dest.relative_to(OUT).as_posix(), "source": src, "variety": VARIETY[src],
                 "original": f.name, "conf": round(conf, 3), "turned": 0, "check_iou": ""}
            if src == "rocole":   # the hand outline, carried into the upright frame the detector saw
                raw = Image.open(f)
                hand = outlines[f.name]
                o = raw.getexif().get(274, 1)
                if o in ORIENT:
                    hand = move_box(hand, raw.size, ORIENT[o])
                r["check_iou"] = round(ld.iou(hand, box), 3) if box else 0.0
                box = hand   # the detector failed the D-001 gate here (median IoU 0.829): the hand outline is used
            else:   # peru: the colour-threshold box on the plain paper, the detector as a cross-check
                pb = paper_box(dest)
                r["check_iou"] = round(ld.iou(pb, box), 3) if pb and box else 0.0
                box = pb
            if box is None:
                dest.unlink()
                r["status"] = "no box"
                rows.append(r)
                continue
            im = Image.open(dest)
            W, H = im.size
            if (box[2] - box[0]) * W > (box[3] - box[1]) * H:
                box = move_box(box, im.size, Image.ROTATE_90)
                im.transpose(Image.ROTATE_90).save(dest, "JPEG", quality=95)
                r["turned"] = 1
            r.update(status="ok", **{k: f"{v:.4f}" for k, v in zip(("x0", "y0", "x1", "y1"), box)})
            rows.append(r)
        ok = [r for r in rows if r["source"] == src and r["status"] == "ok"]
        print(f"  unreadable {unreadable}; near-duplicates dropped {dups}; boxed {len(ok)}, no box {len(kept) - len(ok)}; turned upright "
              f"{sum(r['turned'] for r in ok)}; median detector confidence {np.median([r['conf'] for r in ok]):.2f}")
        if src == "rocole":
            ious = np.array([r["check_iou"] for r in ok])
            print(f"  detector vs RoCoLe's own outline: median IoU {np.median(ious):.3f}, IoU < 0.5 on {np.mean(ious < 0.5):.1%} "
                  f"-> {'passes' if np.median(ious) >= 0.85 else 'FAILS'} the D-001 gate (median >= 0.85)")
        else:
            ious = np.array([r["check_iou"] for r in ok])
            print(f"  colour-threshold box vs detector: median IoU {np.median(ious):.3f}; below 0.8 (to look at): "
                  f"{[r['file'] for r in ok if r['check_iou'] < 0.8]}")
    fields = ["file", "source", "variety", "status", "x0", "y0", "x1", "y1", "conf", "turned", "check_iou", "original"]
    with open(manifest(cond), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=fields, restval="")
        w.writeheader()
        w.writerows(rows)
    print(f"-> {manifest(cond)}")


def leaf_mask(r, raw_outlines):
    """Full-size float mask (0-1) of a prepared public photo's leaf, in the stored (upright, maybe turned) frame."""
    from scipy import ndimage
    im = Image.open(OUT / r["file"])
    if r["source"] == "rocole":
        raw = Image.open(RAW / "rocole" / ("rust" if r["file"].startswith("rocole_rust/") else "healthy") / r["original"])
        m = Image.new("L", raw.size)
        ImageDraw.Draw(m).polygon(raw_outlines[r["original"]], fill=255)
        o = raw.getexif().get(274, 1)
        if o in ORIENT:
            m = m.transpose(ORIENT[o])
        if r["turned"] == "1":
            m = m.transpose(Image.ROTATE_90)
        m = m.resize(im.size, Image.BILINEAR)
    else:
        hsv = np.asarray(im.convert("RGB").convert("HSV"), np.float32)
        h, s = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255
        lab, n = ndimage.label(ndimage.binary_closing((h >= 25) & (h <= 110) & (s >= 0.12), iterations=4))
        blob = lab == 1 + np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)))
        m = Image.fromarray((ndimage.binary_fill_holes(blob) * 255).astype(np.uint8))
    return m.filter(ImageFilter.GaussianBlur(2))


def composite(cond="healthy"):
    """Composites of one condition's leaves; backgrounds always from the healthy RoCoLe photos. Seed 0 for healthy
    (E-002's composites, unchanged), 1 for rust."""
    c = json.load(open(RAW / "rocole" / "RoCoLE-coco.json", encoding="utf-8"))
    ann = {a["image_id"]: a for a in c["annotations"]}
    polys = {im["file_name"].rsplit("-", 1)[-1]: [tuple(p) for p in np.reshape(ann[im["id"]]["segmentation"][0], (-1, 2))]
             for im in c["images"]}
    rows = [r for r in csv.DictReader(open(manifest(cond), encoding="utf-8")) if r["status"] == "ok"]
    backgrounds = [r["file"] for r in csv.DictReader(open(manifest("healthy"), encoding="utf-8"))
                   if r["source"] == "rocole" and r["status"] == "ok"]
    rng = np.random.default_rng(CONDITIONS.index(cond))
    comp = OUT / folder("composite", cond)
    comp.mkdir(exist_ok=True)
    out = []
    for r in rows:
        im = Image.open(OUT / r["file"]).convert("RGB")
        mask = leaf_mask(r, polys)
        W, H = im.size
        x0, y0, x1, y1 = (float(r[k]) * s for k, s in zip(("x0", "y0", "x1", "y1"), (W, H, W, H)))
        m = 0.15 * max(x1 - x0, y1 - y0)
        cut = tuple(round(v) for v in (max(0, x0 - m), max(0, y0 - m), min(W, x1 + m), min(H, y1 + m)))
        leaf, lm = im.crop(cut), mask.crop(cut)
        bg_file = rng.choice([b for b in backgrounds if b != r["file"]])
        bg = Image.open(OUT / bg_file).convert("RGB")
        BW, BH = bg.size
        s = rng.uniform(0.45, 0.75) * BH / (y1 - y0)
        if leaf.width * s > BW:   # never wider than the background
            s = 0.95 * BW / leaf.width
        leaf = leaf.resize((max(1, round(leaf.width * s)), max(1, round(leaf.height * s))), Image.LANCZOS)
        lm = lm.resize(leaf.size, Image.BILINEAR)
        px, py = int(rng.integers(0, BW - leaf.width + 1)), int(rng.integers(0, BH - leaf.height + 1))
        bg.paste(leaf, (px, py), lm)
        bb = np.array(lm).astype(np.float32) > 127
        ys, xs = np.where(bb)
        box = ((px + xs.min()) / BW, (py + ys.min()) / BH, (px + xs.max() + 1) / BW, (py + ys.max() + 1) / BH)
        dest = comp / f"{r['source']}_{Path(r['file']).stem}.jpg"
        bg.save(dest, "JPEG", quality=95)
        out.append({"file": dest.relative_to(OUT).as_posix(), "source": r["source"], "variety": r["variety"],
                    "status": "ok", **{k: f"{v:.4f}" for k, v in zip(("x0", "y0", "x1", "y1"), box)},
                    "leaf_from": r["file"], "background": bg_file})
    with open(manifest(cond, composite=True), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(out[0]))
        w.writeheader()
        w.writerows(out)
    print(f"{len(out)} composites -> {manifest(cond, composite=True)}")


if __name__ == "__main__":
    import sys
    cond = "rust" if "rust" in sys.argv else "healthy"
    composite(cond) if "composite" in sys.argv else main(cond)
