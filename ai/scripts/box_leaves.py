"""Local GUI tool for drawing one box around the main leaf in every on-site
training photo. The boxes feed a later "loose crop" step that cuts away most
of the background (dirt, shoes, framing differences) without touching a
single leaf pixel.

How to draw: drag a box SNUG around the whole leaf -- tip and stalk end
included. If the frame cuts off the tip or the stalk end, box what is
visible and press T (tip) and/or B (base) before Enter: those photos are
kept but flagged, so training with and without them can be compared.
Both can apply. Same for a finger/shoe/clothing inside the box: press O. Don't add your own margin: the crop step adds the same margin to
every box, so every photo gets identical padding. If several leaves are in
frame, box the one the photo is clearly about (centred / in focus).

Integrity: the tool never shows the variety, phone or folder, and serves
photos in a fixed random order, so boxes can't drift between Arabica and
Robusta without anyone noticing.

Usage:
    python scripts/box_leaves.py           the original day-folder photos
    python scripts/box_leaves.py round2    the next photo round: every photo in
                                           data_round2/manifest.csv (built by
                                           prepare_round2.py), vivo test photos
                                           included -- they need the same crop at
                                           test time. Output annotations/leaf_boxes_round2.csv
                                           If leaf_detector.py prebox has run, the detector's
                                           box is shown on each new photo: Enter accepts it,
                                           drag to redraw. "from_detector" records whether the
                                           saved box is the detector's, unchanged.
    python scripts/box_leaves.py recheck   only the photos in annotations/recheck_edge.csv
                                           (box reaches the photo edge, no T/B flag), with
                                           the saved box and flags shown. Question for each:
                                           does the leaf CONTINUE past the photo edge (press
                                           T / B for that end) or just touch it (no flag)?
                                           Enter saves. Every change is also logged to
                                           annotations/recheck_done.csv (flags before/after).

Keys:
    drag mouse  draw the box (drag again to redraw)
    T           toggle "tip cut off by the frame"   (set before Enter)
    B           toggle "base/stalk end cut off"      (set before Enter)
    O           toggle "other object inside the box" -- finger, hand, shoe, clothing
                (still box the WHOLE leaf; never shrink the box to avoid the object)
    W           toggle "wet leaf / visible water droplets"
    S           toggle "hard-edged shadow over roughly a quarter or more of the leaf"
                (not soft, even shade over the whole leaf; not tiny specks)
    Enter/Space save the box (and T/B flags), next photo
    U           mark unusable (no clear single leaf, most of the leaf missing, blurred)
    Backspace   go back one photo (its saved box is shown; redraw to change it)
    Q / Esc     quit -- everything confirmed so far is already saved

Output: annotations/leaf_boxes.csv (resumable; one row per photo).
Coordinates are fractions 0..1 of the photo AFTER applying its EXIF
rotation, so they don't depend on screen size or resolution.
"""
import csv
import random
import re
import sys
import threading
import tkinter as tk
from datetime import datetime
from pathlib import Path

from PIL import Image, ImageOps, ImageTk
import pillow_heif

pillow_heif.register_heif_opener()

HERE = Path(__file__).resolve().parent.parent
SOURCE_ROOT = Path(r"C:\Users\Admin\Downloads\Capstone Reference Thingy\Picture For Training")
OUT_CSV = HERE / "annotations" / "leaf_boxes.csv"
EXCLUDED_CSV = HERE / "annotations" / "excluded_photos.csv"
ROUND2 = len(sys.argv) > 1 and sys.argv[1] == "round2"
RECHECK = len(sys.argv) > 1 and sys.argv[1] == "recheck"
RECHECK_LIST = HERE / "annotations" / "recheck_edge.csv"
RECHECK_DONE = HERE / "annotations" / "recheck_done.csv"
if ROUND2:
    SOURCE_ROOT = HERE / "data_round2"
    OUT_CSV = HERE / "annotations" / "leaf_boxes_round2.csv"
    EXCLUDED_CSV = HERE / "annotations" / "excluded_photos_round2.csv"
    PRE_CSV = HERE / "annotations" / "leaf_boxes_round2_pre.csv"
    REVIEW_CSV = HERE / "annotations" / "review_round2.csv"   # round2_review.py: which photos a person checks  # detector boxes (leaf_detector.py prebox)
FLAGS = ("tip_cut", "base_cut", "object_in_box", "wet", "shadow")
FIELDS = ["photo", "x0", "y0", "x1", "y1", *FLAGS, "status", "saved_at"] + (["from_detector"] if ROUND2 else [])
DAY_DIR = re.compile(r"^day\s*(\d+)", re.IGNORECASE)
MIN_BOX = 0.03
PAD = 45  # px of empty canvas around the photo: drag into it to reach the photo's edge (boxes clamp to the photo)  # boxes smaller than 3% of the photo's width/height are treated as accidental clicks


def find_photos():
    """Paths relative to SOURCE_ROOT, in a fixed shuffled order, minus the
    photos already excluded by an objective rule (annotations/excluded_photos.csv)."""
    excluded = set()
    if EXCLUDED_CSV.exists():
        excluded = {r["photo"] for r in csv.DictReader(open(EXCLUDED_CSV, encoding="utf-8"))}
    photos = []
    if ROUND2:
        photos = [r["file"] for r in csv.DictReader(open(SOURCE_ROOT / "manifest.csv", encoding="utf-8"))]
    for cls in () if ROUND2 else ("Arabica", "Robusta"):
        for day_dir in sorted((SOURCE_ROOT / cls).iterdir()):
            if day_dir.is_dir() and DAY_DIR.match(day_dir.name):
                photos += [p.relative_to(SOURCE_ROOT).as_posix() for p in sorted(day_dir.iterdir()) if p.is_file()]
    random.Random(2026).shuffle(photos)
    if ROUND2 and REVIEW_CSV.exists():   # only the photos picked for a person (round2_review.py); the rest are auto-accepted
        wanted = {r["photo"] for r in csv.DictReader(open(REVIEW_CSV, encoding="utf-8"))}
        photos = [p for p in photos if p in wanted]
    if RECHECK:
        wanted = {r["photo"] for r in csv.DictReader(open(RECHECK_LIST, encoding="utf-8"))}
        photos = [p for p in photos if p in wanted]
    return [p for p in photos if p not in excluded]


def recheck_done():
    if not RECHECK_DONE.exists():
        return set()
    return {r["photo"] for r in csv.DictReader(open(RECHECK_DONE, encoding="utf-8"))}


def log_recheck(photo, before, after):
    new = not RECHECK_DONE.exists()
    with open(RECHECK_DONE, "a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["photo", "flags_before", "flags_after", "box_changed", "status", "checked_at"])
        if new:
            w.writeheader()
        w.writerow({"photo": photo, "flags_before": " ".join(k for k in FLAGS if str(before.get(k) or "") == "1"),
                    "flags_after": " ".join(k for k in FLAGS if str(after.get(k) or "") == "1"),
                    "box_changed": int(any(str(before.get(k)) != str(after.get(k)) for k in ("x0", "y0", "x1", "y1"))),
                    "status": after["status"], "checked_at": after["saved_at"]})


def load_boxes():
    if not OUT_CSV.exists():
        return {}
    return {r["photo"]: r for r in csv.DictReader(open(OUT_CSV, encoding="utf-8"))}


def save_boxes(boxes):
    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT_CSV.with_suffix(".tmp")
    with open(tmp, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(boxes.values())
    tmp.replace(OUT_CSV)


def load_display(rel, max_w, max_h):
    """Open, apply EXIF rotation, scale to fit the screen area."""
    with Image.open(SOURCE_ROOT / rel) as im:
        if im.format == "JPEG":
            im.draft("RGB", (max_w, max_h))  # fast JPEG decode at reduced size
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((max_w, max_h), Image.BILINEAR)
        return im.copy()


class BoxApp:
    def __init__(self, root):
        self.root = root
        self.photos = find_photos()
        self.boxes = load_boxes()
        self.pre = {}
        if ROUND2 and PRE_CSV.exists():
            self.pre = {r["photo"]: [float(r[k]) for k in ("x0", "y0", "x1", "y1")]
                        for r in csv.DictReader(open(PRE_CSV, encoding="utf-8"))}
        self.max_w = root.winfo_screenwidth() - 80
        self.max_h = root.winfo_screenheight() - 170
        self.cache = {}
        if RECHECK:   # resume at the first photo not rechecked yet
            done = recheck_done()
            self.i = next((k for k, p in enumerate(self.photos) if p not in done), len(self.photos))
        else:
            self.i = next((k for k, p in enumerate(self.photos) if p not in self.boxes), len(self.photos))

        root.title("Leaf boxes")
        self.info = tk.Label(root, font=("Arial", 11), anchor="w", justify="left")
        self.info.pack(fill="x", padx=10, pady=(8, 2))
        self.canvas = tk.Canvas(root, width=self.max_w, height=self.max_h, bg="#2b2b2b",
                                highlightthickness=0, cursor="crosshair")
        self.canvas.pack(padx=10, pady=4)
        tk.Label(root, font=("Arial", 10), fg="#555",
                 text="Drag a snug box around the whole leaf  |  T = tip cut  |  B = base cut  |  O = object in box  |  W = wet  |  S = hard shadow  |  "
                      "Enter/Space = save + next  |  U = unusable  |  Backspace = back  |  Q = quit").pack(pady=(0, 8))

        self.canvas.bind("<ButtonPress-1>", self.on_press)
        self.canvas.bind("<B1-Motion>", self.on_drag)
        for key in ("<Return>", "<space>"):
            root.bind(key, lambda e: self.confirm("ok"))
        root.bind("<Key-u>", lambda e: self.confirm("unusable"))
        root.bind("<Key-t>", lambda e: self.toggle("tip_cut"))
        root.bind("<Key-b>", lambda e: self.toggle("base_cut"))
        root.bind("<Key-o>", lambda e: self.toggle("object_in_box"))
        root.bind("<Key-w>", lambda e: self.toggle("wet"))
        root.bind("<Key-s>", lambda e: self.toggle("shadow"))
        root.bind("<BackSpace>", lambda e: self.go(self.i - 1))
        for key in ("<Key-q>", "<Escape>"):
            root.bind(key, lambda e: root.destroy())
        self.show()

    # -- image loading (current + background prefetch of the next few)
    def get(self, k):
        rel = self.photos[k]
        if rel not in self.cache:
            self.cache[rel] = load_display(rel, self.max_w - 2 * PAD, self.max_h - 2 * PAD)
        return self.cache[rel]

    def prefetch(self):
        def work(start):
            for k in range(start, min(start + 3, len(self.photos))):
                try:
                    self.get(k)
                except Exception:
                    pass
        threading.Thread(target=work, args=(self.i + 1,), daemon=True).start()
        keep = set(self.photos[max(0, self.i - 2):self.i + 4])
        for rel in [r for r in self.cache if r not in keep]:
            self.cache.pop(rel, None)

    def show(self):
        self.canvas.delete("all")
        self.rect = None
        done = sum(1 for p in self.photos if p in self.boxes)
        if self.i >= len(self.photos):
            self.info.config(text=f"All {len(self.photos)} photos done ({done} saved). You can close the window.")
            return
        im = self.get(self.i)
        self.scale = im.size
        self.ox, self.oy = (self.max_w - im.width) // 2, (self.max_h - im.height) // 2
        self.tk_img = ImageTk.PhotoImage(im)
        self.canvas.create_image(self.ox, self.oy, anchor="nw", image=self.tk_img)
        self.box = None
        prev = self.boxes.get(self.photos[self.i])
        self.flags = {k for k in FLAGS if prev and str(prev.get(k) or "") == "1"}
        note = ""
        if prev and prev["status"] == "ok":
            self.box = [float(prev[k]) for k in ("x0", "y0", "x1", "y1")]
            self.draw_box()
            note = "  (saved box shown -- Enter keeps it)"
            if RECHECK:
                note = ("   RECHECK: does the leaf CONTINUE past the photo's edge? T = tip end cut, B = stalk end cut; "
                        "no flag = it only touches. Enter saves")
        elif prev:
            note = "  (marked unusable)"
        elif self.photos[self.i] in self.pre:
            self.box = list(self.pre[self.photos[self.i]])
            self.draw_box()
            note = "  (detector's box shown -- Enter accepts it, drag to redraw)"
        self.done, self.note = done, note
        self.update_info()
        self.prefetch()

    def update_info(self, warning=""):
        flags = "   |   FLAGS: " + ", ".join(f.replace("_", " ") for f in sorted(self.flags)) if self.flags else ""
        self.info.config(text=f"Photo {self.i + 1} of {len(self.photos)}   |   {self.done} saved{self.note}{flags}{warning}")

    def toggle(self, flag):
        if self.i >= len(self.photos):
            return
        self.flags ^= {flag}
        self.update_info()

    # -- drawing
    def to_frac(self, x, y):
        w, h = self.scale
        return min(max((x - self.ox) / w, 0), 1), min(max((y - self.oy) / h, 0), 1)

    def on_press(self, e):
        self.start = self.to_frac(e.x, e.y)
        self.box = None

    def on_drag(self, e):
        x, y = self.to_frac(e.x, e.y)
        (sx, sy) = self.start
        self.box = [min(sx, x), min(sy, y), max(sx, x), max(sy, y)]
        self.draw_box()

    def draw_box(self):
        w, h = self.scale
        x0, y0, x1, y1 = self.box
        coords = (self.ox + x0 * w, self.oy + y0 * h, self.ox + x1 * w, self.oy + y1 * h)
        if self.rect:
            self.canvas.coords(self.rect, *coords)
        else:
            self.rect = self.canvas.create_rectangle(*coords, outline="#39ff14", width=2)

    # -- saving / navigation
    def confirm(self, status):
        if self.i >= len(self.photos):
            return
        if status == "ok":
            if not self.box or (self.box[2] - self.box[0]) < MIN_BOX or (self.box[3] - self.box[1]) < MIN_BOX:
                self.root.bell()
                self.update_info("   <- draw a box first (or U for unusable)")
                return
            x0, y0, x1, y1 = (f"{v:.4f}" for v in self.box)
        else:
            x0 = y0 = x1 = y1 = ""
        rel = self.photos[self.i]
        before = dict(self.boxes.get(rel, {}))
        flags = self.flags if status == "ok" else set()
        self.boxes[rel] = {"photo": rel, "x0": x0, "y0": y0, "x1": x1, "y1": y1,
                           **{k: int(k in flags) for k in FLAGS},
                           "status": status, "saved_at": datetime.now().isoformat(timespec="seconds")}
        if ROUND2:
            pre = self.pre.get(rel)
            self.boxes[rel]["from_detector"] = int(status == "ok" and pre is not None
                                                   and all(abs(a - b) < 1e-4 for a, b in zip(self.box, pre)))
        save_boxes(self.boxes)
        if RECHECK:
            log_recheck(rel, before, self.boxes[rel])
        self.go(self.i + 1)

    def go(self, k):
        self.i = max(0, min(k, len(self.photos)))
        self.show()


def main():
    root = tk.Tk()
    BoxApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()
