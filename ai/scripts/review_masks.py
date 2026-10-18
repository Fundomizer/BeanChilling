"""Local GUI tool for checking every leaf mask traced by segment_leaves.py
before it is used. One look per photo:

  GREEN line   the traced outline of the leaf (after clean_mask: background specks
               dropped, holes inside the leaf filled)
  YELLOW line  the padded outline actually used (grown outward by PAD_FRAC of the
               box's longer side); everything outside it becomes grey
  dimmed area  what would be greyed out

Accept a mask only if the YELLOW line keeps the WHOLE leaf -- tip, stalk end
and every bit of the wavy margin -- and the green line follows the leaf (not a
neighbouring leaf or a hand). Otherwise reject it; rejected photos fall back to
the plain box crop, so nothing is lost.

Like box_leaves.py, the tool never shows the variety, phone or folder, and uses
a fixed shuffled order.

Keys:
    Enter/Space  accept
    R            reject (outline wrong or cuts into the leaf)
    Backspace    back one photo
    Q / Esc      quit -- everything confirmed so far is saved

Usage: python scripts/review_masks.py     Output: annotations/mask_review.csv (resumable)
"""
import csv
import random
import threading
import tkinter as tk
from datetime import datetime
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageTk

from box_leaves import PAD, load_display
from segment_leaves import ANN, MASK_DIR

PAD_FRAC = 0.03  # decided before any mask was reviewed; padded_mask() below is the one definition
OUT_CSV = ANN / "mask_review.csv"
FIELDS = ["photo", "verdict", "saved_at"]


KEEP_FRAC = 0.10  # decided 2026-10-02 after the first review attempt showed background specks


def clean_mask(mask: np.ndarray) -> np.ndarray:
    """SAM marks the leaf plus many tiny background specks. Keep the largest piece (the
    leaf) and any piece at least KEEP_FRAC of its size (a leaf cut in two by a stem
    crossing it), drop the rest, and fill holes inside the leaf (droplets and shine
    sometimes punch holes in it). The same rule for every photo."""
    m = mask.astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    if n <= 1:
        return mask.astype(bool)
    areas = stats[1:, cv2.CC_STAT_AREA]
    keep = 1 + np.where(areas >= KEEP_FRAC * areas.max())[0]
    kept = np.isin(labels, keep).astype(np.uint8)
    # Fill holes: flood the background from the border; whatever stays unreached is a hole.
    h, w = kept.shape
    flood = kept.copy()
    border = np.zeros((h + 2, w + 2), np.uint8)
    for y, x in ((0, 0), (0, w - 1), (h - 1, 0), (h - 1, w - 1)):
        if flood[y, x] == 0:
            cv2.floodFill(flood, border, (x, y), 2)
    return (flood != 2) | (kept == 1)


def padded_mask(mask: np.ndarray, box_frac) -> np.ndarray:
    """Grow a 0/1 mask outward by PAD_FRAC of the box's longer side (in mask pixels)."""
    h, w = mask.shape
    longer = max((box_frac[2] - box_frac[0]) * w, (box_frac[3] - box_frac[1]) * h)
    r = max(1, round(PAD_FRAC * longer))
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    return cv2.dilate(mask.astype(np.uint8), kernel) > 0


def overlay(photo, mask_file, box_frac, max_w, max_h):
    im = load_display(photo, max_w, max_h)
    raw = clean_mask(np.asarray(Image.open(MASK_DIR / mask_file)) > 127)
    pad = padded_mask(raw, box_frac)
    size = im.size
    raw = cv2.resize(raw.astype(np.uint8), size, interpolation=cv2.INTER_NEAREST)
    pad = cv2.resize(pad.astype(np.uint8), size, interpolation=cv2.INTER_NEAREST)
    a = np.asarray(im).copy()
    a[pad == 0] = (a[pad == 0] * 0.35).astype(np.uint8)
    for m, colour in ((pad, (255, 214, 0)), (raw, (57, 255, 20))):
        contours, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(a, contours, -1, colour, 2)
    return Image.fromarray(a)


class ReviewApp:
    def __init__(self, root):
        self.root = root
        boxes = {b["photo"]: b for b in csv.DictReader(open(ANN / "leaf_boxes.csv", encoding="utf-8"))}
        masks = list(csv.DictReader(open(ANN / "leaf_masks.csv", encoding="utf-8")))
        random.Random(7).shuffle(masks)
        self.items = [(m["photo"], m["mask_file"], tuple(float(boxes[m["photo"]][k]) for k in ("x0", "y0", "x1", "y1")))
                      for m in masks]
        self.verdicts = {}
        if OUT_CSV.exists():
            self.verdicts = {r["photo"]: r for r in csv.DictReader(open(OUT_CSV, encoding="utf-8"))}
        self.max_w = root.winfo_screenwidth() - 80 - 2 * PAD
        self.max_h = root.winfo_screenheight() - 170 - 2 * PAD
        self.cache = {}
        self.i = next((k for k, it in enumerate(self.items) if it[0] not in self.verdicts), len(self.items))

        root.title("Mask review")
        self.info = tk.Label(root, font=("Arial", 11), anchor="w")
        self.info.pack(fill="x", padx=10, pady=(8, 2))
        self.canvas = tk.Canvas(root, width=self.max_w + 2 * PAD, height=self.max_h + 2 * PAD, bg="#2b2b2b", highlightthickness=0)
        self.canvas.pack(padx=10, pady=4)
        tk.Label(root, font=("Arial", 10), fg="#555",
                 text="YELLOW must keep the whole leaf (tip, stalk end, wavy edge)  |  Enter/Space = accept  |  "
                      "R = reject  |  Backspace = back  |  Q = quit").pack(pady=(0, 8))
        for key in ("<Return>", "<space>"):
            root.bind(key, lambda e: self.decide("accept"))
        root.bind("<Key-r>", lambda e: self.decide("reject"))
        root.bind("<BackSpace>", lambda e: self.go(self.i - 1))
        for key in ("<Key-q>", "<Escape>"):
            root.bind(key, lambda e: root.destroy())
        self.show()

    def get(self, k):
        photo = self.items[k][0]
        if photo not in self.cache:
            self.cache[photo] = overlay(*self.items[k], self.max_w, self.max_h)
        return self.cache[photo]

    def prefetch(self):
        def work(start):
            for k in range(start, min(start + 3, len(self.items))):
                try:
                    self.get(k)
                except Exception:
                    pass
        threading.Thread(target=work, args=(self.i + 1,), daemon=True).start()
        keep = {it[0] for it in self.items[max(0, self.i - 2):self.i + 4]}
        for p in [p for p in self.cache if p not in keep]:
            self.cache.pop(p, None)

    def show(self):
        self.canvas.delete("all")
        done = len(self.verdicts)
        if self.i >= len(self.items):
            self.info.config(text=f"All {len(self.items)} masks reviewed. You can close the window.")
            return
        im = self.get(self.i)
        self.tk_img = ImageTk.PhotoImage(im)
        self.canvas.create_image(PAD + (self.max_w - im.width) // 2, PAD + (self.max_h - im.height) // 2,
                                 anchor="nw", image=self.tk_img)
        prev = self.verdicts.get(self.items[self.i][0])
        note = f"   (saved: {prev['verdict']})" if prev else ""
        self.info.config(text=f"Mask {self.i + 1} of {len(self.items)}   |   {done} reviewed{note}")
        self.prefetch()

    def decide(self, verdict):
        if self.i >= len(self.items):
            return
        photo = self.items[self.i][0]
        self.verdicts[photo] = {"photo": photo, "verdict": verdict, "saved_at": datetime.now().isoformat(timespec="seconds")}
        tmp = OUT_CSV.with_suffix(".tmp")
        with open(tmp, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=FIELDS)
            w.writeheader()
            w.writerows(self.verdicts.values())
        tmp.replace(OUT_CSV)
        self.go(self.i + 1)

    def go(self, k):
        self.i = max(0, min(k, len(self.items)))
        self.show()


def main():
    root = tk.Tk()
    ReviewApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()
