"""Server for the Leaf Photo Checker (ai/capture/checker/): serves the page and stores the
photos the phones upload, organised by who uploaded them.

The check itself runs on the phone (the page); the server only stores the ORIGINAL file,
byte for byte, and logs the phone's verdict:

  capture_round2/<day>/<Name (Phone)>/<Arabica|Robusta|Unlabelled>/Tree <n>/<original name>   verdict OK
  capture_round2_retakes/<day>/<Name (Phone)>/<variety>/Tree <n>/<original name>             verdict RETAKE
  capture_round2/upload_log.csv                                                              every upload
  capture_round2_thumbs/<day>/<Name (Phone)>/<tree>/<small preview>.jpg                     for the team view

<day> (YYYY-MM-DD) is the session: the day the phone took the photo into the app. Leaf numbers count per day
and tree; the TREE itself is the same tree on every day (prepare_round2.py reads only the variety and
"Tree <n>" folders, so a tree's photos from all days stay one tree for the training splits).

Team view: GET /api/tree?code=...&day=YYYY-MM-DD&tree=A3[&v=<version the phone has>] lists, per uploader and leaf
number, the newest uploaded photo of that tree on that day (leaf numbers line up because every phone shoots the
same leaf in turn). GET /api/days lists the sessions with how many photos / trees / phones each has.
Fixing mistakes (own photos only, team code required): POST /api/move moves a photo to another tree
(refused if that leaf already has the uploader's photo, unless replace=1: then that photo is set aside
in capture_round2_deleted/replaced/; leaf numbers are never shifted);
POST /api/delete moves it to capture_round2_deleted/ (nothing is erased). Both are logged (MOVED /
DELETED rows). POST /api/batch re-files several of the uploader's photos at once (the app's select mode: shift leaf
numbers, move to another tree): every move is checked first, then all are applied under one lock, or none. The same photo uploaded again under a different tree is refused (409).

capture_round2/ is laid out the way prepare_round2.py reads it (variety folder + "Tree <n>"
folder; the phone itself comes from each photo's EXIF). The retakes folder is never read
by the scripts. The same photo uploaded twice (same bytes, same uploader, same tree and leaf) is stored once.

Team code and practice spaces: the team code (set with --code, default below) files photos into the real
folders above. ANY OTHER code is a practice space of its own, with the same layout under
capture_practice/<code>/ (photos/, retakes/, thumbs/, deleted/, its own upload_log.csv): a wrong or test code
never mixes with the real data, and each space only sees its own photos. GET /api/space tells the phone which
kind its code is. capture_practice/ is never read by the scripts. Files over 40 MB are refused.
Practice is capped, because anyone with the link can type any code: at most PRACTICE_MAX_SPACES practice codes and
PRACTICE_MAX_BYTES on disk for all of them together; beyond that an upload is refused (413, "practice ... full").

Usage: python capture/capture_server.py [--port 8766] [--code beanchilling] [--host 127.0.0.1] [--data <folder>]
(--data: keep all photo folders under another folder, e.g. for a test run on the laptop; default ai/)
"""
import argparse
import csv
import hashlib
import json
import re
import threading
from datetime import datetime
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

HERE = Path(__file__).resolve().parent.parent
CHECKER = Path(__file__).resolve().parent / "checker"
OK_ROOT = HERE / "capture_round2"
RETAKE_ROOT = HERE / "capture_round2_retakes"
THUMB_ROOT = HERE / "capture_round2_thumbs"   # small previews for the team view (never read by the scripts)
DELETED_ROOT = HERE / "capture_round2_deleted"   # "deleted" photos are moved here, never erased
PRACTICE_ROOT = HERE / "capture_practice"   # one folder per non-team code (never read by the scripts)
VARIETY = {"A": "Arabica", "R": "Robusta", "U": "Unlabelled"}
FIELDS = ["time", "day", "uploader", "name", "phone", "tree", "variety", "leaf", "verdict", "reasons", "file", "bytes", "md5",
          "duplicate", "thumb", "user_agent"]
MAX_THUMB = 300 * 1024
LOCK = threading.Lock()
MAX_BYTES = 40 * 1024 * 1024
PRACTICE_MAX_BYTES = 500 * 1024 * 1024   # all practice spaces together (the disk can't be filled through a wrong code)
PRACTICE_MAX_SPACES = 20

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_BYTES + 1024 * 1024


@app.after_request
def allow_other_origins(resp):
    """Phones whose installed app still lives at an OLD tunnel address (the quick-tunnel link changes when the
    tunnel restarts) find this server's new address in the Gist (capture_tunnel.py) and call the API from
    there, i.e. from another origin. Every API call still needs the team code."""
    if request.path.startswith("/api/"):
        resp.headers["Access-Control-Allow-Origin"] = "*"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST"
    return resp
TEAM_CODE = "beanchilling"


# ---- profanity (names, phone names and codes become folder names here). Same lists + rules as index.html's isProfane.
PROFANE_PARTS = ['nigger', 'niger', 'nigga', 'niga', 'nigr', 'nyga', 'nibba', 'knegr', 'kneegr', 'faggot', 'fagot', 'fuck', 'fuk', 'motherf', 'shit', 'bitch', 'cunt', 'pussy', 'asshole', 'whore', 'slut', 'retard', 'rapist', 'gokys', 'putangina', 'putanginamo', 'tangina', 'tanginamo', 'tarantado', 'punyeta', 'punyemas', 'pakyu', 'pakyo', 'kantot', 'kantut', 'jakol', 'jakul', 'hindot', 'siraulo', 'inamo', 'hitler']
PROFANE_WORDS = set(['ass', 'dick', 'cock', 'cum', 'sex', 'porn', 'penis', 'vagina', 'fag', 'kys', 'kms', 'nazi', 'rape', 'negro', 'wtf', 'stfu', 'puta', 'gago', 'gaga', 'tanga', 'bobo', 'ulol', 'ulul', 'kupal', 'leche', 'letse', 'hayop', 'tite', 'titi', 'puke', 'pekpek', 'bayag', 'burat', 'pokpok', 'shet', 'syet', 'buang', 'engot', 'inutil', 'bwisit', 'bwiset', 'pota', 'potangina'])
_LEET = str.maketrans("013457@$!|", "oieastasii")


def is_profane(text):
    """True if a name / phone / code contains a slur or swear word (leetspeak, repeated letters, spaces between letters
    and sound-alikes included). Strong words count anywhere, milder ones only as a whole word."""
    t = (text or "").lower().translate(_LEET)
    tokens = re.findall(r"[a-z]+", t)
    squash = lambda w: re.sub(r"(.)\1+", r"\1", w)
    joined = "".join(tokens)
    if any(p in joined or p in squash(joined) for p in PROFANE_PARTS):
        return True
    return any(w in PROFANE_WORDS or squash(w) in PROFANE_WORDS for w in tokens)


def clean(text, n=40):
    """Safe for a folder name: letters, digits, space, dot, dash, underscore."""
    return re.sub(r"[^A-Za-z0-9 ._-]+", "", text).strip()[:n]


class Space:
    """Where one team code's photos live: the real folders for the team code, capture_practice/<code>/ for any other."""

    def __init__(self, code):
        self.main = code == TEAM_CODE
        if self.main:
            self.name, self.ok, self.retake, self.thumb, self.deleted = "", OK_ROOT, RETAKE_ROOT, THUMB_ROOT, DELETED_ROOT
        else:
            self.name = clean(code).strip(" .")   # never "", "." or ".." (space_of refuses those)
            base = PRACTICE_ROOT / self.name
            self.ok, self.retake, self.thumb, self.deleted = base / "photos", base / "retakes", base / "thumbs", base / "deleted"
        self.log = self.ok / "upload_log.csv"


def practice_room(sp, size):
    """None if a practice upload of `size` bytes fits, else the reason it is refused."""
    names, total = set(), 0
    if PRACTICE_ROOT.exists():
        for d in PRACTICE_ROOT.iterdir():
            if d.is_dir():
                names.add(d.name.lower())   # Windows folder names ignore case
                total += sum(f.stat().st_size for f in d.rglob("*") if f.is_file())
    if sp.name.lower() not in names and len(names) >= PRACTICE_MAX_SPACES:
        return f"too many practice codes on the server; use the code 'practice' or the team code"
    if total + size > PRACTICE_MAX_BYTES:
        return f"practice storage is full ({PRACTICE_MAX_BYTES // (1024 * 1024)} MB for all practice codes); tell the coordinator"
    return None


def space_of(code):
    """The space for a request's team code, or None (no usable code at all, or a profane one)."""
    code = (code or "").strip()
    if is_profane(code):
        return None
    if code == TEAM_CODE:
        return Space(code)
    return Space(code) if clean(code).strip(" .") else None


def request_space():
    return space_of(request.values.get("code", ""))


def no_code():
    return jsonify(error="team code needed (or not allowed)"), 403


def parse_tree(code):
    code = code.strip().upper().replace(" ", "")
    if len(code) < 2 or code[0] not in VARIETY or not code[1:].isdigit():
        return None
    return VARIETY[code[0]], int(code[1:])


def log_rows(sp):
    """Every logged upload, oldest first: logs set aside by an older version of this server, then the current one
    (order matters: when the log is replayed, later rows win)."""
    for p in sorted(sp.ok.glob("upload_log_old_*.csv")) + ([sp.log] if sp.log.exists() else []):
        yield from csv.DictReader(open(p, encoding="utf-8"))


DAY = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def today():
    return datetime.now().strftime("%Y-%m-%d")


def rowday(r):
    """The session (day) a log row belongs to; rows written before days existed: the day they were logged."""
    return r.get("day") or (r.get("time") or "")[:10]


def log_key(sp):
    return tuple((p.name, p.stat().st_size) for p in sorted(sp.ok.glob("upload_log*.csv")))


def rotate_old_log():
    """An older version wrote fewer columns: set that log aside instead of mixing column layouts."""
    log = OK_ROOT / "upload_log.csv"
    if log.exists():
        with open(log, encoding="utf-8") as fh:
            header = fh.readline().strip().split(",")
        if header != FIELDS:
            log.rename(log.with_name(f"upload_log_old_{datetime.now():%Y%m%d_%H%M%S}.csv"))


def known_md5(sp, folder):
    """This uploader's photos already stored, by md5 -> the latest log row (moves update it; deleted ones drop out)."""
    out = {}
    for r in log_rows(sp):
        if r.get("uploader") != folder or not r.get("md5"):
            continue
        if r.get("verdict") in ("DELETED", "REPLACED"):
            out.pop(r["md5"], None)
        elif r.get("verdict") in ("OK", "RETAKE") and r.get("duplicate") != "1":
            out[r["md5"]] = r
    # A photo no longer in the dataset doesn't count, even if its log row was written without an md5.
    return {m: r for m, r in out.items() if (HERE / r.get("file", "")).is_file()}


@app.get("/api/space")
def space_view():
    """Which kind of code the phone has: the team's (real data) or a practice space of its own."""
    sp = request_space()
    if sp is None:
        return no_code()
    return jsonify(main=sp.main, space=sp.name)


@app.post("/api/upload")
def upload():
    # Refused for good (400: the phone drops it) -- the app refuses these at setup, so only a bypass gets here.
    if any(is_profane(request.form.get(k, "")) for k in ("name", "phone", "code")):
        return jsonify(error="name, phone or team code not allowed"), 400
    sp = request_space()
    if sp is None:
        return no_code()
    name, phone = clean(request.form.get("name", "")), clean(request.form.get("phone", ""))
    tree = parse_tree(request.form.get("tree", ""))
    f = request.files.get("photo")
    if not name or not phone or tree is None or f is None:
        return jsonify(error="name, phone, tree code (like A3) and a photo are all needed"), 400
    data = f.read()
    if len(data) > MAX_BYTES:
        return jsonify(error="file too large"), 413
    variety, n = tree
    verdict = "OK" if request.form.get("verdict") == "OK" else "RETAKE"
    uploader = f"{name} ({phone})"
    md5 = hashlib.md5(data).hexdigest()
    fname = clean(Path(f.filename or "photo.jpg").name, 80) or "photo.jpg"
    leaf = request.form.get("leaf", "")
    leaf = str(int(leaf)) if leaf.isdigit() and 0 < int(leaf) < 10000 else ""
    thumb = request.files.get("thumb")
    thumb_rel = ""
    day = request.form.get("day", "")
    day = day if DAY.match(day) else today()   # the session the photo was taken into (sent by the phone)
    with LOCK:
        if not sp.main:
            full = practice_room(sp, len(data) + MAX_THUMB)
            if full:
                return jsonify(error=full), 413
        seen = known_md5(sp, uploader)
        prev = seen.get(md5)
        if prev and (rowday(prev) != day or prev.get("tree") != f"{variety[0]}{n}" or (leaf and prev.get("leaf") and prev["leaf"] != leaf)):
            # The same photo is already filed as another day, tree or leaf: refuse instead of quietly pointing at it
            # (two leaves sharing one file would make deleting one of them delete the other).
            # The same day, tree AND leaf again is just a re-send (e.g. the reply was lost): "already uploaded".
            on = f" on {rowday(prev)}" if rowday(prev) != day else ""
            return jsonify(error=f"already uploaded under tree {prev.get('tree')}, leaf {prev.get('leaf') or '?'}{on}"), 409
        if md5 in seen:
            rel = seen[md5]["file"]
            dup = "1"
        else:
            if thumb is not None:
                tdata = thumb.read(MAX_THUMB + 1)
                if 0 < len(tdata) <= MAX_THUMB:
                    tdir = sp.thumb / day / uploader / f"{variety[0]}{n}"
                    tdir.mkdir(parents=True, exist_ok=True)
                    tpath = tdir / f"{Path(fname).stem}_{md5[:6]}.jpg"
                    tpath.write_bytes(tdata)
                    thumb_rel = tpath.relative_to(sp.thumb).as_posix()
            root = sp.ok if verdict == "OK" else sp.retake
            folder = root / day / uploader / variety / f"Tree {n}"
            folder.mkdir(parents=True, exist_ok=True)
            dest = folder / fname
            if dest.exists():
                dest = folder / f"{dest.stem}_{md5[:6]}{dest.suffix}"
            dest.write_bytes(data)
            rel = dest.relative_to(HERE).as_posix()
            dup = ""
        # A retake of a photo that had already been uploaded ("wrong leaf"): set the old one aside, so the
        # dataset keeps one photo per leaf. Logged BEFORE the new row so the team view ends on the new photo.
        rep = request.form.get("replaces", "")
        if rep and not dup:
            old = own_file(sp, uploader, rep)
            if old is not None and old != (HERE / rel).resolve():
                prev = last_row_for(sp, old.relative_to(HERE).as_posix()) or {}
                gone = sp.deleted / "replaced" / old.relative_to(sp.ok.resolve())
                gone.parent.mkdir(parents=True, exist_ok=True)
                if gone.exists():
                    gone = gone.with_name(f"{gone.stem}_{datetime.now():%H%M%S}{gone.suffix}")
                old.replace(gone)
                log_change(sp, uploader, prev.get("tree", ""), prev.get("leaf", ""), "REPLACED", f"replaced by {fname}",
                           gone.relative_to(HERE).as_posix(), prev.get("md5", ""), day=rowday(prev) if prev else day)
        sp.ok.mkdir(parents=True, exist_ok=True)
        new = not sp.log.exists()
        with open(sp.log, "a", newline="", encoding="utf-8") as fh:
            w = csv.DictWriter(fh, fieldnames=FIELDS)
            if new:
                w.writeheader()
            w.writerow({"time": datetime.now().isoformat(timespec="seconds"), "day": day, "uploader": uploader, "name": name,
                        "phone": phone, "tree": f"{variety[0]}{n}", "variety": variety, "leaf": leaf, "verdict": verdict,
                        "reasons": request.form.get("reasons", "")[:300], "file": rel, "bytes": len(data), "md5": md5,
                        "duplicate": dup, "thumb": thumb_rel, "user_agent": request.headers.get("User-Agent", "")[:160]})
    # The tree's team status comes back with every upload, so a phone that is shooting needs no extra check.
    return jsonify(ok=True, duplicate=bool(dup), stored=rel, team=tree_payload(sp, f"{variety[0]}{n}", day))


def own_file(sp, uploader, rel):
    """The stored path, only if it is one of this uploader's OK photos in this space."""
    p, root = (HERE / rel).resolve(), sp.ok.resolve()
    if root not in p.parents or not p.is_file():
        return None
    return p if uploader in p.relative_to(root).parts[:2] else None   # <day>/<uploader>/... (or an older <uploader>/...)


def log_change(sp, uploader, tree, leaf, verdict, reasons, rel, md5="", thumb="", day=""):
    sp.ok.mkdir(parents=True, exist_ok=True)
    new = not sp.log.exists()
    name, _, phone = uploader.partition(" (")
    with open(sp.log, "a", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=FIELDS)
        if new:
            w.writeheader()
        w.writerow({"time": datetime.now().isoformat(timespec="seconds"), "day": day, "uploader": uploader, "name": name,
                    "phone": phone.rstrip(")"), "tree": tree, "variety": VARIETY.get(tree[:1], ""), "leaf": leaf,
                    "verdict": verdict, "reasons": reasons, "file": rel, "md5": md5, "thumb": thumb})


def last_row_for(sp, rel):
    found = None
    for r in log_rows(sp):
        if r.get("file") == rel and r.get("verdict") == "OK":
            found = r
    return found


@app.post("/api/move")
def move_photo():
    """Photographer filed a photo under the wrong tree: move it (and its preview) to the right one."""
    sp = request_space()
    if sp is None:
        return no_code()
    uploader = f"{clean(request.form.get('name', ''))} ({clean(request.form.get('phone', ''))})"
    src = own_file(sp, uploader, request.form.get("stored", ""))
    tree = parse_tree(request.form.get("tree", ""))
    leaf = request.form.get("leaf", "")
    if src is None or tree is None or not leaf.isdigit():
        return jsonify(error="photo not found, or bad tree/leaf"), 400
    variety, n = tree
    with LOCK:
        old = last_row_for(sp, src.relative_to(HERE).as_posix()) or {}
        day = rowday(old) if old else today()   # a photo moves between trees of its own session only
        # Leaf numbers are never shifted. A move into a leaf that already has this uploader's photo is refused,
        # unless the photographer chose "Replace": then that photo is set aside (never erased) first.
        taken = tree_cells(sp, f"{variety[0]}{n}", day).get((uploader, int(leaf)))
        if taken and taken["file"] != src.relative_to(HERE).as_posix():
            if request.form.get("replace") != "1":
                return jsonify(error=f"leaf {leaf} of {variety[0]}{n} already has your photo"), 409
            occupant = own_file(sp, uploader, taken["file"])
            if occupant is not None:
                occupant_md5 = (last_row_for(sp, taken["file"]) or {}).get("md5", "")
                gone = sp.deleted / "replaced" / occupant.relative_to(sp.ok.resolve())
                gone.parent.mkdir(parents=True, exist_ok=True)
                if gone.exists():
                    gone = gone.with_name(f"{gone.stem}_{datetime.now():%H%M%S}{gone.suffix}")
                occupant.replace(gone)
                log_change(sp, uploader, f"{variety[0]}{n}", leaf, "REPLACED", f"replaced by a photo moved from elsewhere",
                           gone.relative_to(HERE).as_posix(), occupant_md5, day=day)
        folder = sp.ok / day / uploader / variety / f"Tree {n}"
        folder.mkdir(parents=True, exist_ok=True)
        if src.parent == folder.resolve():   # same tree, only the leaf number changes
            dest = src
        else:
            dest = folder / src.name
            if dest.exists():
                dest = folder / f"{src.stem}_moved{src.suffix}"
            src.replace(dest)
        rel = dest.relative_to(HERE).as_posix()
        log_change(sp, uploader, old.get("tree", ""), old.get("leaf", ""), "MOVED", f"moved to {variety[0]}{n}",
                   src.relative_to(HERE).as_posix(), old.get("md5", ""), day=day)
        log_change(sp, uploader, f"{variety[0]}{n}", leaf, "OK", f"moved here from {old.get('tree', '?')}; " + old.get("reasons", ""),
                   rel, old.get("md5", ""), old.get("thumb", ""), day=day)
    return jsonify(ok=True, stored=rel)


@app.post("/api/batch")
def batch_move():
    """Several of this uploader's photos re-filed at once (select mode: shift leaf numbers by one, move to another
    tree). All or nothing: every photo and target is checked first; then all moves are applied under one lock.
    A target leaf that holds one of the uploader's photos which is NOT itself moving refuses the whole batch
    (leaf numbers are never shifted by the server on its own). Each photo stays in its own session (day)."""
    sp = request_space()
    if sp is None:
        return no_code()
    uploader = f"{clean(request.form.get('name', ''))} ({clean(request.form.get('phone', ''))})"
    try:
        ops = json.loads(request.form.get("ops", ""))
        assert isinstance(ops, list) and 0 < len(ops) <= 500
    except (ValueError, AssertionError):
        return jsonify(error="bad batch"), 400
    with LOCK:
        plan, sources, targets = [], set(), set()
        for op in ops:
            if not isinstance(op, dict):
                return jsonify(error="bad batch"), 400
            src = own_file(sp, uploader, str(op.get("stored", "")))
            tree = parse_tree(str(op.get("tree", "")))
            leaf = str(op.get("leaf", ""))
            if src is None or tree is None or not leaf.isdigit() or not 0 < int(leaf) < 10000:
                return jsonify(error=f"photo not found, or bad tree/leaf ({op.get('stored', '')})"), 400
            rel = src.relative_to(HERE).as_posix()
            old = last_row_for(sp, rel) or {}
            day = rowday(old) if old else today()
            code, leaf = f"{tree[0][0]}{tree[1]}", int(leaf)
            if rel in sources or (day, code, leaf) in targets:
                return jsonify(error="the same photo or the same target leaf twice in one batch"), 400
            sources.add(rel); targets.add((day, code, leaf))
            plan.append((src, rel, old, tree, code, leaf, day))
        for src, rel, old, tree, code, leaf, day in plan:
            taken = tree_cells(sp, code, day).get((uploader, leaf))
            if taken and taken["file"] not in sources:
                return jsonify(error=f"leaf {leaf} of {code} already has your photo"), 409
        done = []
        for src, rel, old, (variety, n), code, leaf, day in plan:
            folder = sp.ok / day / uploader / variety / f"Tree {n}"
            folder.mkdir(parents=True, exist_ok=True)
            if src.parent == folder.resolve():   # same tree: only the leaf number changes, the file stays
                dest = src
            else:
                dest, k = folder / src.name, 1
                while dest.exists():
                    dest = folder / f"{src.stem}_moved{k}{src.suffix}"; k += 1
                src.replace(dest)
            done.append((rel, dest.relative_to(HERE).as_posix(), old, code, leaf, day))
        # All MOVED rows first, then all OK rows: when the log is replayed, a photo moving INTO a leaf that another
        # photo of this batch is leaving must not be removed by that photo's MOVED row.
        for rel, new, old, code, leaf, day in done:
            log_change(sp, uploader, old.get("tree", ""), old.get("leaf", ""), "MOVED", f"moved to {code} leaf {leaf} (batch)",
                       rel, old.get("md5", ""), day=day)
        for rel, new, old, code, leaf, day in done:
            log_change(sp, uploader, code, str(leaf), "OK", f"moved here from {old.get('tree', '?')} leaf {old.get('leaf', '?')} (batch); "
                       + old.get("reasons", ""), new, old.get("md5", ""), old.get("thumb", ""), day=day)
    return jsonify(ok=True, stored=[d[1] for d in done])


@app.post("/api/delete")
def delete_photo():
    """Photographer deleted a photo: move it out of the dataset (kept in the space's deleted/ folder)."""
    sp = request_space()
    if sp is None:
        return no_code()
    uploader = f"{clean(request.form.get('name', ''))} ({clean(request.form.get('phone', ''))})"
    src = own_file(sp, uploader, request.form.get("stored", ""))
    if src is None:
        return jsonify(error="photo not found"), 404
    with LOCK:
        old = last_row_for(sp, src.relative_to(HERE).as_posix()) or {}
        dest = sp.deleted / src.relative_to(sp.ok.resolve())
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists():
            dest = dest.with_name(f"{dest.stem}_{datetime.now():%H%M%S}{dest.suffix}")
        src.replace(dest)
        log_change(sp, uploader, old.get("tree", ""), old.get("leaf", ""), "DELETED", "deleted by the photographer",
                   dest.relative_to(HERE).as_posix(), old.get("md5", ""), day=rowday(old) if old else "")
    return jsonify(ok=True)


@app.get("/api/tree")
def tree_view():
    """Team view of one tree: for each uploader and leaf number, the latest uploaded photo."""
    sp = request_space()
    if sp is None:
        return no_code()
    tree = parse_tree(request.args.get("tree", ""))
    if tree is None:
        return jsonify(error="bad tree code"), 400
    day = request.args.get("day", "")
    team = tree_payload(sp, f"{tree[0][0]}{tree[1]}", day if DAY.match(day) else today())
    if request.args.get("v") == team["v"]:   # the phone already has this version: a few bytes instead of the list
        return jsonify(same=True, v=team["v"])
    return jsonify(team)


@app.get("/api/days")
def days_view():
    """The sessions: per day, how many photos / trees / phones are filed now (the app's Days list)."""
    sp = request_space()
    if sp is None:
        return no_code()
    with LOCK:
        cells = all_cells(sp)
    out = {}
    for (day, tree), t in cells.items():
        if t:
            d = out.setdefault(day, {"photos": 0, "trees": set(), "phones": set()})
            d["photos"] += len(t); d["trees"].add(tree); d["phones"].update(u for u, _ in t)
    return jsonify(days=[{"day": k, "photos": d["photos"], "trees": len(d["trees"]), "phones": len(d["phones"]),
                          "tree_list": sorted(d["trees"], key=lambda t: ("ARU".find(t[0]), int(t[1:]) if t[1:].isdigit() else 0))}
                         for k, d in sorted(out.items(), reverse=True)])


_TEAM_CACHE = {}   # space folder -> {"key": log state, "trees": {(day, tree): payload}}


def tree_payload(sp, code, day):
    """The team view of one tree on one day + a version tag "v" that changes whenever it does. Cached until the
    log grows, so phones checking often cost almost nothing."""
    with LOCK:   # never half-read a log row that is being written
        key = log_key(sp)
        cache = _TEAM_CACHE.setdefault(sp.ok, {"key": None, "trees": {}})
        if key != cache["key"]:
            cache.update(key=key, trees={})
        if (day, code) not in cache["trees"]:
            cells = tree_cells(sp, code, day)
            out = sorted((dict(c) for c in cells.values()), key=lambda c: (c["uploader"], c["leaf"]))   # incl. "file": phones match their own list to it
            team = {"tree": code, "day": day, "uploaders": sorted({u for u, _ in cells}),
                    "leaves": max((l for _, l in cells), default=0), "cells": out}
            team["v"] = hashlib.md5(repr(sorted(team.items())).encode()).hexdigest()[:12]
            cache["trees"][(day, code)] = team
        return cache["trees"][(day, code)]


_CELLS = {}   # space folder -> {"key": log state, "cells": ...}


def all_cells(sp):
    """(day, tree) -> {(uploader, leaf): the photo filed there now}, from one replay of the space's whole log (cached
    until the log grows). Later rows win; MOVED / DELETED / REPLACED rows take a photo out of its leaf."""
    key = log_key(sp)
    cache = _CELLS.setdefault(sp.ok, {"key": None, "cells": {}})
    if key != cache["key"]:
        cells = {}
        for r in log_rows(sp):
            if not r.get("tree") or r.get("duplicate") == "1" or not (r.get("leaf") or "").isdigit():
                continue
            t, k = cells.setdefault((rowday(r), r["tree"]), {}), (r["uploader"], int(r["leaf"]))
            if r.get("verdict") in ("MOVED", "DELETED", "REPLACED"):
                t.pop(k, None)
            elif r.get("verdict") == "OK":
                t[k] = {"uploader": r["uploader"], "leaf": int(r["leaf"]), "time": r["time"], "file": r.get("file", ""),
                        "kept": "KEPT ANYWAY" in r.get("reasons", ""), "thumb": r.get("thumb", "")}
        cache.update(key=key, cells=cells)
    return cache["cells"]


def tree_cells(sp, code, day=None):
    """(uploader, leaf) -> the photo currently filed there for tree `code` on `day` (default: today)."""
    return dict(all_cells(sp).get((day or today(), code), {}))


@app.get("/api/thumb")
def thumb_file():
    sp = request_space()
    if sp is None:
        return no_code()
    p = (sp.thumb / request.args.get("f", "")).resolve()
    if sp.thumb.resolve() not in p.parents or not p.is_file():
        return jsonify(error="not found"), 404
    return send_from_directory(p.parent, p.name, max_age=86400)


CONFIG = Path(__file__).resolve().parent / "config.json"   # optional; edit it to change the app's behaviour, no restart needed
DEFAULT_CONFIG = {"gallery_without_camera_info": "block"}   # "block" (default) or "warn" (e.g. if iPhones strip it)


@app.get("/api/config")
def config_view():
    """Settings the app reads on every start (no team code: nothing secret in here)."""
    cfg = dict(DEFAULT_CONFIG)
    try:
        cfg.update(json.loads(CONFIG.read_text(encoding="utf-8-sig")))
    except (OSError, ValueError):
        pass
    return jsonify(cfg)


@app.get("/api/ping")
def ping():
    return jsonify(ok=True, app="bc-collection")   # lets a phone confirm a discovered address is this app's server


@app.get("/")
def index():
    return send_from_directory(CHECKER, "index.html")


@app.get("/<path:name>")
def static_file(name):
    return send_from_directory(CHECKER, name)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8766)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--code", default=TEAM_CODE)
    ap.add_argument("--data", default=None, help="folder for all photo folders (default: ai/)")
    a = ap.parse_args()
    TEAM_CODE = a.code
    if a.data:   # every path is rebuilt under the other folder (stored paths in the log stay relative to it)
        HERE = Path(a.data).resolve()
        HERE.mkdir(parents=True, exist_ok=True)
        OK_ROOT, RETAKE_ROOT = HERE / "capture_round2", HERE / "capture_round2_retakes"
        THUMB_ROOT, DELETED_ROOT, PRACTICE_ROOT = HERE / "capture_round2_thumbs", HERE / "capture_round2_deleted", HERE / "capture_practice"
    OK_ROOT.mkdir(exist_ok=True)
    rotate_old_log()
    print(f"Leaf Photo Checker + uploads on http://{a.host}:{a.port}  (team code: {TEAM_CODE})")
    print(f"Photos go to {OK_ROOT} (and {RETAKE_ROOT} for retakes); other codes to {PRACTICE_ROOT}\\<code>")
    app.run(host=a.host, port=a.port, threaded=True)
