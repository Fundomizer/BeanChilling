"""Local GUI tool for hand-labeling unlabeled leaf photos as Arabica or
Robusta. No labels exist for these -- someone who can tell the varieties
apart (or using the visual cues below, from the thesis's own citation of
Subroto, 2024) sorts them one at a time with a keypress.

Usage:
    python scripts/label_leaves.py <source_folder>

Labeled images are COPIED (originals untouched) into:
    raw_field/arabica/
    raw_field/robusta/
at the project root, alongside a labels.csv manifest (filename, label) so
progress is resumable -- already-labeled images are skipped on a re-run,
and closing the window mid-session loses nothing already confirmed.

Keys:
    A          -> arabica
    R          -> robusta
    S          -> skip / unsure (not copied, can be revisited by deleting
                  its row from raw_field/labels.csv)
    Backspace  -> undo the previous label and see that image again
    Q / Esc    -> quit (progress so far is already saved)

Visual cues (Subroto, 2024, as cited in the thesis): Arabica leaves are
smaller and smoother with more pointed tips; Robusta leaves are larger and
coarser with wavy margins.
"""
import csv
import shutil
import sys
import tkinter as tk
from pathlib import Path

from PIL import Image, ImageTk

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


class LabelingApp:
    def __init__(self, source_dir: Path, out_dir: Path):
        self.source_dir = source_dir
        self.out_dir = out_dir
        self.manifest_path = out_dir / "labels.csv"
        (out_dir / "arabica").mkdir(parents=True, exist_ok=True)
        (out_dir / "robusta").mkdir(parents=True, exist_ok=True)

        self.labeled = self._load_manifest()
        all_images = sorted(
            p for p in source_dir.rglob("*") if p.suffix.lower() in IMAGE_EXTS
        )
        self.queue = [p for p in all_images if p.name not in self.labeled]
        self.history = []  # for undo: (path, label)
        self.index = 0

        if not all_images:
            print(f"no images found under {source_dir}")
            sys.exit(1)

        self.root = tk.Tk()
        self.root.title("Coffee leaf labeler")
        self.root.geometry("900x760")

        self.info_label = tk.Label(self.root, font=("Segoe UI", 11), justify="left")
        self.info_label.pack(pady=6)

        self.image_label = tk.Label(self.root)
        self.image_label.pack(expand=True, fill="both")

        self.status_label = tk.Label(self.root, font=("Segoe UI", 10), fg="#555")
        self.status_label.pack(pady=4)

        hint = (
            "A = arabica (smaller, smoother, pointed tip)   "
            "R = robusta (larger, coarser, wavy margin)   "
            "S = skip   Backspace = undo   Q = quit"
        )
        tk.Label(self.root, text=hint, font=("Segoe UI", 10), fg="#333").pack(pady=6)

        self.root.bind("<KeyPress-a>", lambda e: self.label_current("arabica"))
        self.root.bind("<KeyPress-A>", lambda e: self.label_current("arabica"))
        self.root.bind("<KeyPress-r>", lambda e: self.label_current("robusta"))
        self.root.bind("<KeyPress-R>", lambda e: self.label_current("robusta"))
        self.root.bind("<KeyPress-s>", lambda e: self.skip_current())
        self.root.bind("<KeyPress-S>", lambda e: self.skip_current())
        self.root.bind("<BackSpace>", lambda e: self.undo())
        self.root.bind("<KeyPress-q>", lambda e: self.root.destroy())
        self.root.bind("<Escape>", lambda e: self.root.destroy())

        self.show_current()

    def _load_manifest(self) -> set[str]:
        if not self.manifest_path.exists():
            with open(self.manifest_path, "w", newline="", encoding="utf-8") as f:
                csv.writer(f).writerow(["filename", "label"])
            return set()
        with open(self.manifest_path, newline="", encoding="utf-8") as f:
            return {row["filename"] for row in csv.DictReader(f)}

    def _append_manifest(self, filename: str, label: str):
        with open(self.manifest_path, "a", newline="", encoding="utf-8") as f:
            csv.writer(f).writerow([filename, label])

    def show_current(self):
        if self.index >= len(self.queue):
            self.image_label.config(image="", text="All images labeled. Close the window.")
            self.status_label.config(text=f"{len(self.labeled)} labeled total.")
            return

        path = self.queue[self.index]
        img = Image.open(path).convert("RGB")
        img.thumbnail((820, 620))
        photo = ImageTk.PhotoImage(img)
        self.image_label.image = photo
        self.image_label.config(image=photo, text="")
        self.info_label.config(text=path.name)
        self.status_label.config(
            text=f"{self.index + 1}/{len(self.queue)} remaining this session "
                 f"({len(self.labeled)} already labeled)"
        )

    def label_current(self, label: str):
        if self.index >= len(self.queue):
            return
        path = self.queue[self.index]
        dest = self.out_dir / label / path.name
        shutil.copy2(path, dest)
        self._append_manifest(path.name, label)
        self.labeled.add(path.name)
        self.history.append((path, label))
        self.index += 1
        self.show_current()

    def skip_current(self):
        if self.index >= len(self.queue):
            return
        self.history.append((self.queue[self.index], None))
        self.index += 1
        self.show_current()

    def undo(self):
        if not self.history:
            return
        self.index -= 1
        path, label = self.history.pop()
        if label is not None:
            (self.out_dir / label / path.name).unlink(missing_ok=True)
            self.labeled.discard(path.name)
            # rewrite manifest without this row (simplest correct approach
            # for a tool expected to label a few hundred images at a time)
            rows = []
            with open(self.manifest_path, newline="", encoding="utf-8") as f:
                rows = [r for r in csv.DictReader(f) if r["filename"] != path.name]
            with open(self.manifest_path, "w", newline="", encoding="utf-8") as f:
                writer = csv.writer(f)
                writer.writerow(["filename", "label"])
                for r in rows:
                    writer.writerow([r["filename"], r["label"]])
        self.show_current()

    def run(self):
        self.root.mainloop()


def main():
    if len(sys.argv) != 2:
        print("usage: python scripts/label_leaves.py <source_folder>")
        sys.exit(1)

    source_dir = Path(sys.argv[1]).expanduser().resolve()
    if not source_dir.is_dir():
        print(f"not a directory: {source_dir}")
        sys.exit(1)

    out_dir = Path(__file__).resolve().parent.parent / "raw_field"
    app = LabelingApp(source_dir, out_dir)
    app.run()


if __name__ == "__main__":
    main()
