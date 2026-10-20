"""Report on uploaded photos, for checking what a phone actually sends (e.g. the iPhone test on a spare tree):
per photo the uploader, leaf, whether the camera information (EXIF make/model, date taken) survived, the
resolution, file type and size. Deleted / replaced photos are included, so testers can delete right away.
Standard library only.

Usage: python capture/check_uploads.py [--day YYYY-MM-DD] [--tree U99]
"""
import argparse
import csv
import struct
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
ROOTS = [("", HERE / "capture_round2"), ("deleted", HERE / "capture_round2_deleted"),
         ("replaced", HERE / "capture_round2_deleted" / "replaced")]
VARIETY = {"A": "Arabica", "R": "Robusta", "U": "Unlabelled"}


def tiff(b, t):
    le = b[t:t + 2] == b"II"
    u16 = lambda o: struct.unpack_from("<H" if le else ">H", b, t + o)[0]
    u32 = lambda o: struct.unpack_from("<I" if le else ">I", b, t + o)[0]
    def text(n, at):
        return b[t + at:t + at + n].split(b"\0")[0].decode("ascii", "replace").strip()
    def ifd(at):
        out = {}
        for i in range(u16(at)):
            e = at + 2 + i * 12
            tag, typ, cnt = u16(e), u16(e + 2), u32(e + 4)
            if typ == 2:
                out[tag] = text(cnt, e + 8 if cnt <= 4 else u32(e + 8))
            elif tag in (0x8769, 0x0112):
                out[tag] = u32(e + 8) if tag == 0x8769 else u16(e + 8)
        return out
    i0 = ifd(u32(4))
    ex = ifd(i0[0x8769]) if 0x8769 in i0 else {}
    make, model = i0.get(0x010F, ""), i0.get(0x0110, "")
    camera = model if model.lower().startswith(make.lower()) else f"{make} {model}".strip()   # same rule as prepare_round2.py
    return camera, ex.get(0x9003) or i0.get(0x0132, ""), i0.get(0x0112, 1)


def info(path):
    """(type, camera, taken, orientation, width, height) read from the file itself."""
    b = path.read_bytes()
    if b[4:12] in (b"ftypheic", b"ftypheix", b"ftypmif1", b"ftyphevc"):
        return "HEIC", "?", "?", "?", 0, 0
    if b[:2] != b"\xff\xd8":
        return path.suffix.upper().lstrip(".") or "?", "", "", "", 0, 0
    camera = taken = ""; orient = 1; w = h = 0; o = 2
    while o + 4 <= len(b) and b[o] == 0xFF:
        m = b[o + 1]
        n = struct.unpack_from(">H", b, o + 2)[0]
        if m == 0xE1 and b[o + 4:o + 10] == b"Exif\0\0" and not camera:
            try:
                camera, taken, orient = tiff(b, o + 10)
            except (struct.error, IndexError):
                pass
        if m in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack_from(">HH", b, o + 5)
            break
        o += 2 + n
    if orient in (5, 6, 7, 8):
        w, h = h, w   # as the photo is meant to be seen
    return "JPEG", camera, taken, orient, w, h


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--day", default=date.today().isoformat())
    ap.add_argument("--tree", default="U99")
    a = ap.parse_args()
    variety, n = VARIETY[a.tree[0].upper()], a.tree[1:]
    rows = []
    for state, root in ROOTS:
        base = root / a.day
        if not base.is_dir():
            continue
        for p in sorted(base.glob(f"*/{variety}/Tree {n}/*")):
            if p.is_file():
                rows.append((state or "in dataset", p.relative_to(base).parts[0], p) + info(p))
    log = {}
    lp = HERE / "capture_round2" / "upload_log.csv"
    if lp.exists():
        for r in csv.DictReader(open(lp, encoding="utf-8")):
            if r.get("file"):
                log[Path(r["file"]).name] = r
    print(f"Photos of tree {a.tree} on {a.day}: {len(rows)}\n")
    day_exif = a.day.replace("-", ":")
    for state, uploader, p, typ, camera, taken, orient, w, h in rows:
        r = log.get(p.name, {})
        mp = f"{w}x{h} ({w * h / 1e6:.1f} MP)" if w else "?"
        problems = [x for x, bad in [("NO CAMERA INFO", typ == "JPEG" and not camera), ("no date taken", typ == "JPEG" and not taken),
                                     ("taken on another day", bool(taken) and not taken.startswith(day_exif)),
                                     ("small (< 2000 px)", 0 < max(w, h) < 2000), ("not JPEG", typ != "JPEG")] if bad]
        print(f"- {uploader} | leaf {r.get('leaf', '?')} | {state} | {p.name}")
        print(f"    camera: {camera or '-'} | taken: {taken or '-'} | {typ} {mp} | {p.stat().st_size / 1e6:.1f} MB | orientation {orient}")
        print(f"    {'OK' if not problems else 'PROBLEM: ' + ', '.join(problems)}")
    if not rows:
        print("Nothing found. Check the day and tree, and that the phones were set to that tree.")


if __name__ == "__main__":
    main()
