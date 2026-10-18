"""Local GUI tool for marking which end of each leaf is the TIP, for step 3
(alignment). The leaf's long axis is already known from its traced outline
(align_leaves.py) and is shown straightened vertically; the automatic
tip-vs-base guess was not reliable enough (a third of leaves ambiguous), so a
person decides the up/down.

Each leaf is shown at random either way up, so the automatic guess can't
influence the answer. Like the other tools, the variety, phone and folder are
never shown, and the order is a fixed shuffle.

Keys:
    Up arrow     the tip is at the TOP
    Down arrow   the tip is at the BOTTOM
    U            can't tell (both ends cut off, or no clear tip) -- stays unaligned
    Backspace    back one leaf
    Q / Esc      quit -- everything confirmed so far is saved

Usage: python scripts/label_tips.py      Output: annotations/tip_labels.csv (resumable);
       column final_rotate_deg = the rotation that puts the tip up (blank for "can't tell").
"""
import csv
import random
import threading
import tkinter as tk
from datetime import datetime
from pathlib import Path

from PIL import Image, ImageOps, ImageTk
import pillow_heif

from align_leaves import rotate_point
from box_leaves import PAD

pillow_heif.register_heif_opener()

HERE = Path(__file__).resolve().parent.parent
ANN = HERE / "annotations"
SOURCE_ROOT = Path(r"C:\Users\Admin\Downloads\Capstone Reference Thingy\Picture For Training")
OUT_CSV = ANN / "tip_labels.csv"
FIELDS = ["photo", "shown_rotate_deg", "answer", "final_rotate_deg", "saved_at"]
VIEW_MARGIN = 0.15


def straightened_view(photo, box, angle, max_w, max_h):
    """The photo rotated by `angle` about the box centre, cropped to the rotated box + a margin."""
    with Image.open(SOURCE_ROOT / photo) as im:
        if im.format == "JPEG":
            im.draft("RGB", (1600, 1600))
        im = ImageOps.exif_transpose(im).convert("RGB")
    im.thumbnail((1600, 1600))
    W, H = im.size
    x0, y0, x1, y1 = box[0] * W, box[1] * H, box[2] * W, box[3] * H
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    rot = im.rotate(angle, resample=Image.BILINEAR, center=(cx, cy), fillcolor=(43, 43, 43))
    pts = [rotate_point(x, y, cx, cy, angle) for x, y in ((x0, y0), (x1, y0), (x0, y1), (x1, y1))]
    rx0, rx1 = min(p[0] for p in pts), max(p[0] for p in pts)
    ry0, ry1 = min(p[1] for p in pts), max(p[1] for p in pts)
    m = VIEW_MARGIN * max(rx1 - rx0, ry1 - ry0)
    view = rot.crop((round(max(0, rx0 - m)), round(max(0, ry0 - m)), round(min(W, rx1 + m)), round(min(H, ry1 + m))))
    view.thumbnail((max_w, max_h), Image.BILINEAR)
    return view


class TipApp:
    def __init__(self, root):
        self.root = root
        boxes = {b["photo"]: b for b in csv.DictReader(open(ANN / "leaf_boxes.csv", encoding="utf-8"))}
        orient = list(csv.DictReader(open(ANN / "leaf_orientation.csv", encoding="utf-8")))
        rng = random.Random(11)
        rng.shuffle(orient)
        # Shown either way up at random: rotate_deg is the automatic guess, +180 is its opposite.
        self.items = []
        for o in orient:
            shown = float(o["rotate_deg"]) + (180.0 if rng.random() < 0.5 else 0.0)
            shown = (shown + 180.0) % 360.0 - 180.0
            box = tuple(float(boxes[o["photo"]][k]) for k in ("x0", "y0", "x1", "y1"))
            self.items.append((o["photo"], box, round(shown, 2)))
        self.labels = {}
        if OUT_CSV.exists():
            self.labels = {r["photo"]: r for r in csv.DictReader(open(OUT_CSV, encoding="utf-8"))}
        self.max_w = root.winfo_screenwidth() - 80 - 2 * PAD
        self.max_h = root.winfo_screenheight() - 170 - 2 * PAD
        self.cache = {}
        self.i = next((k for k, it in enumerate(self.items) if it[0] not in self.labels), len(self.items))

        root.title("Leaf tips")
        self.info = tk.Label(root, font=("Arial", 11), anchor="w")
        self.info.pack(fill="x", padx=10, pady=(8, 2))
        self.canvas = tk.Canvas(root, width=self.max_w + 2 * PAD, height=self.max_h + 2 * PAD, bg="#2b2b2b", highlightthickness=0)
        self.canvas.pack(padx=10, pady=4)
        tk.Label(root, font=("Arial", 10), fg="#555",
                 text="Where is the TIP?   Up arrow = top   |   Down arrow = bottom   |   U = can't tell   |   "
                      "Backspace = back   |   Q = quit").pack(pady=(0, 8))
        root.bind("<Up>", lambda e: self.answer("top"))
        root.bind("<Down>", lambda e: self.answer("bottom"))
        root.bind("<Key-u>", lambda e: self.answer("unsure"))
        root.bind("<BackSpace>", lambda e: self.go(self.i - 1))
        for key in ("<Key-q>", "<Escape>"):
            root.bind(key, lambda e: root.destroy())
        self.show()

    def get(self, k):
        photo, box, shown = self.items[k]
        if photo not in self.cache:
            self.cache[photo] = straightened_view(photo, box, shown, self.max_w, self.max_h)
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
        if self.i >= len(self.items):
            self.info.config(text=f"All {len(self.items)} leaves done. You can close the window.")
            return
        im = self.get(self.i)
        self.tk_img = ImageTk.PhotoImage(im)
        self.canvas.create_image(PAD + (self.max_w - im.width) // 2, PAD + (self.max_h - im.height) // 2,
                                 anchor="nw", image=self.tk_img)
        prev = self.labels.get(self.items[self.i][0])
        note = f"   (saved: tip {prev['answer']})" if prev else ""
        self.info.config(text=f"Leaf {self.i + 1} of {len(self.items)}   |   {len(self.labels)} done{note}")
        self.prefetch()

    def answer(self, where):
        if self.i >= len(self.items):
            return
        photo, _, shown = self.items[self.i]
        if where == "top":
            final = shown
        elif where == "bottom":
            final = (shown + 360.0) % 360.0 - 180.0  # shown + 180, wrapped to (-180, 180]
        else:
            final = ""
        self.labels[photo] = {"photo": photo, "shown_rotate_deg": shown, "answer": where,
                              "final_rotate_deg": "" if final == "" else round(final, 2),
                              "saved_at": datetime.now().isoformat(timespec="seconds")}
        tmp = OUT_CSV.with_suffix(".tmp")
        with open(tmp, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=FIELDS)
            w.writeheader()
            w.writerows(self.labels.values())
        tmp.replace(OUT_CSV)
        self.go(self.i + 1)

    def go(self, k):
        self.i = max(0, min(k, len(self.items)))
        self.show()


def main():
    root = tk.Tk()
    TipApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()
