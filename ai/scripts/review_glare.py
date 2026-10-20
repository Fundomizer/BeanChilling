"""Gate for step 4 (glare reduction): a person compares 30 random leaves shown
twice, side by side at full screen -- the original and the glare-softened
version, on a random side per leaf, labelled only LEFT / RIGHT -- and marks
whether the leaf looks the same apart from a slight brightness difference.
(The first version labelled the processed side "shine softened", which told the
reviewer what to expect; its 3 answers were discarded and the review restarted
blind on 2026-10-03.)

Decided before review: 3 or more of 30 marked "altered" rejects glare reduction.

Keys:
    A           looks the same (at most slightly brighter or darker)
    X           looks different (milky/flattened shine, smeared, blotchy, texture changed)
    Backspace   back one leaf
    Q / Esc     quit (saved)

Usage: python scripts/review_glare.py     Output: annotations/glare_review.csv
"""
import csv
import random
import tkinter as tk
from datetime import datetime
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps, ImageTk
import pillow_heif

from glare import soften_glare

pillow_heif.register_heif_opener()

HERE = Path(__file__).resolve().parent.parent
ANN = HERE / "annotations"
SOURCE_ROOT = Path(r"C:\Users\Admin\Downloads\Capstone Reference Thingy\Picture For Training")
OUT_CSV = ANN / "glare_review.csv"
FIELDS = ["photo", "verdict", "processed_side", "saved_at"]
N = 30


def pair_view(photo, box, max_w, max_h, processed_right=True):
    im = ImageOps.exif_transpose(Image.open(SOURCE_ROOT / photo)).convert("RGB")
    im.thumbnail((2000, 2000))
    W, H = im.size
    crop = im.crop((round(box[0] * W), round(box[1] * H), round(box[2] * W), round(box[3] * H)))
    before = np.asarray(crop, np.float32) / 255
    after = soften_glare(before)
    gap = np.ones((before.shape[0], 12, 3), np.float32)
    left, right = (before, after) if processed_right else (after, before)
    pair = Image.fromarray((np.concatenate([left, gap, right], 1) * 255).astype(np.uint8))
    pair.thumbnail((max_w, max_h - 24), Image.LANCZOS)
    canvas = Image.new("RGB", (pair.width, pair.height + 24), (43, 43, 43))
    canvas.paste(pair, (0, 24))
    d = ImageDraw.Draw(canvas)
    # Neutral labels, processed side random per leaf: the reviewer isn't told which is which.
    d.text((6, 5), "LEFT", fill=(255, 255, 255))
    d.text((pair.width // 2 + 10, 5), "RIGHT", fill=(255, 255, 255))
    return canvas


class GlareApp:
    def __init__(self, root):
        self.root = root
        boxes = [b for b in csv.DictReader(open(ANN / "leaf_boxes.csv", encoding="utf-8")) if b["status"] == "ok"]
        random.Random(23).shuffle(boxes)
        side = random.Random(29)
        self.items = [(b["photo"], tuple(float(b[k]) for k in ("x0", "y0", "x1", "y1")), side.random() < 0.5)
                      for b in boxes[:N]]
        self.verdicts = {}
        if OUT_CSV.exists():
            self.verdicts = {r["photo"]: r for r in csv.DictReader(open(OUT_CSV, encoding="utf-8"))}
        # Near full screen: the window opens maximised with thin margins (as requested).
        root.state("zoomed")
        self.max_w = root.winfo_screenwidth() - 30
        self.max_h = root.winfo_screenheight() - 110
        self.i = next((k for k, it in enumerate(self.items) if it[0] not in self.verdicts), len(self.items))
        root.title("Glare review")
        self.info = tk.Label(root, font=("Arial", 11), anchor="w")
        self.info.pack(fill="x", padx=10, pady=(2, 0))
        self.canvas = tk.Canvas(root, width=self.max_w, height=self.max_h, bg="#2b2b2b", highlightthickness=0)
        self.canvas.pack(padx=4, pady=2)
        tk.Label(root, font=("Arial", 10), fg="#555",
                 text="Does the leaf look the SAME in both, apart from a slight brightness difference?   "
                      "A = same   |   X = different   |   Backspace = back   |   Q = quit").pack(pady=(0, 2))
        root.bind("<Key-a>", lambda e: self.decide("intact"))
        root.bind("<Key-x>", lambda e: self.decide("altered"))
        root.bind("<BackSpace>", lambda e: self.go(self.i - 1))
        for key in ("<Key-q>", "<Escape>"):
            root.bind(key, lambda e: root.destroy())
        self.show()

    def show(self):
        self.canvas.delete("all")
        if self.i >= len(self.items):
            altered = sum(v["verdict"] == "altered" for v in self.verdicts.values())
            self.info.config(text=f"All {len(self.items)} done: {altered} marked altered. You can close the window.")
            return
        photo, box, processed_right = self.items[self.i]
        im = pair_view(photo, box, self.max_w, self.max_h, processed_right)
        self.tk_img = ImageTk.PhotoImage(im)
        self.canvas.create_image((self.max_w - im.width) // 2, (self.max_h - im.height) // 2, anchor="nw", image=self.tk_img)
        prev = self.verdicts.get(self.items[self.i][0])
        note = f"   (saved: {prev['verdict']})" if prev else ""
        self.info.config(text=f"Leaf {self.i + 1} of {len(self.items)}   |   {len(self.verdicts)} done{note}")

    def decide(self, verdict):
        if self.i >= len(self.items):
            return
        photo = self.items[self.i][0]
        self.verdicts[photo] = {"photo": photo, "verdict": verdict, "processed_side": "right" if self.items[self.i][2] else "left",
                                "saved_at": datetime.now().isoformat(timespec="seconds")}
        with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=FIELDS)
            w.writeheader()
            w.writerows(self.verdicts.values())
        self.go(self.i + 1)

    def go(self, k):
        self.i = max(0, min(k, len(self.items)))
        self.show()


def main():
    root = tk.Tk()
    GlareApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()
