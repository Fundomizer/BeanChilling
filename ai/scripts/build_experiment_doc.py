"""Builds experiments/classifier_investigation.docx: the plain-language write-up
of the classifier investigation. It is the companion to experiment_log.xlsx
(same folder) and cites its sheets and run IDs; numbers are read from the same
results files, so rebuild both after every experiment:

    python scripts/build_experiment_log.py
    python scripts/build_experiment_doc.py

Kept to Word features that survive a Google Docs upload (built-in headings and
list styles, fixed-width tables, Arial).
"""
import csv
import json
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

HERE = Path(__file__).resolve().parent.parent
EXP = HERE / "experiments"
ANN = HERE / "annotations"
OUT = EXP / "classifier_investigation.docx"
XLSX = "experiment_log.xlsx"
GREEN = RGBColor(0x1F, 0x4E, 0x3D)


# ---------------------------------------------------------------- helpers

def setup(doc):
    st = doc.styles["Normal"]
    st.font.name = "Arial"
    st.font.size = Pt(10.5)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Arial")
    st.paragraph_format.space_after = Pt(6)
    for name, size in (("Title", 22), ("Heading 1", 15), ("Heading 2", 12.5), ("Heading 3", 11)):
        s = doc.styles[name]
        s.font.name = "Arial"
        s.font.size = Pt(size)
        s.font.color.rgb = GREEN
        s.element.rPr.rFonts.set(qn("w:eastAsia"), "Arial")
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Inches(8.5), Inches(11)
    for side in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
        setattr(sec, side, Inches(1))


def para(doc, *parts, style=None, italic=False):
    """parts: plain strings, or (text, 'b') for bold."""
    p = doc.add_paragraph(style=style)
    for part in parts:
        text, bold = (part, False) if isinstance(part, str) else (part[0], True)
        r = p.add_run(text)
        r.bold = bold
        r.italic = italic
    return p


def bullet(doc, *parts):
    return para(doc, *parts, style="List Bullet")


def numbered(doc, *parts):
    return para(doc, *parts, style="List Number")


def ref(doc, text):
    p = para(doc, ("Excel: ", "b"), text)
    for r in p.runs:
        r.font.size = Pt(9.5)
        r.font.color.rgb = GREEN
    return p


def shade(cell, hex_fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_fill)
    tcPr.append(shd)


def table(doc, headers, rows, widths):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    for i, w in enumerate(widths):
        t.columns[i].width = Inches(w)
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]
        c.width = Inches(widths[i])
        c.text = ""
        r = c.paragraphs[0].add_run(h)
        r.bold = True
        r.font.size = Pt(9.5)
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        shade(c, "1F4E3D")
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].width = Inches(widths[i])
            cells[i].text = ""
            r = cells[i].paragraphs[0].add_run(str(v))
            r.font.size = Pt(9.5)
    doc.add_paragraph()
    return t


def f3(v):
    return "n/a" if v is None else f"{v:.2f}"


# ---------------------------------------------------------------- data

from parameters import PARAMETERS  # noqa: E402  (shared with build_experiment_log.py)

def load_json(p):
    return json.load(open(p, encoding="utf-8")) if p.exists() else None


def flag_table():
    """Per variety: share of boxed photos carrying each flag."""
    boxes = list(csv.DictReader(open(ANN / "leaf_boxes.csv", encoding="utf-8")))
    flags = ("tip_cut", "base_cut", "object_in_box", "wet", "shadow")
    out = {}
    for cls in ("Arabica", "Robusta"):
        rs = [b for b in boxes if b["photo"].startswith(cls) and b["status"] == "ok"]
        out[cls] = {f: sum(str(b.get(f) or "") == "1" for b in rs) / len(rs) for f in flags}
        out[cls]["n"] = len(rs)
    return out, len(boxes), sum(b["status"] != "ok" for b in boxes)


# ---------------------------------------------------------------- document

def build():
    p001 = load_json(EXP / "preprocess_probe" / "results.json")
    c001 = load_json(EXP / "crop_probe" / "results.json")
    t001 = load_json(EXP / "train_crop" / "results.json")
    flags, n_boxed, n_unusable = flag_table()

    doc = Document()
    setup(doc)
    doc.add_paragraph("Coffee Leaf Classifier: Training Investigation", style="Title")
    para(doc, f"BeanChilling, variety classification module (ResNet-18). Last rebuilt {date.today().isoformat()}.", italic=True)

    para(doc, ("How to read this document. ", "b"),
         f"This is the narrative: what the problem is, what was tried, why, and what it showed. Every number comes "
         f"from the companion spreadsheet {XLSX}, kept in the same folder. Lines marked “Excel:” name the "
         f"sheet and run ID to open for the full figures. Both files open in Google Docs and Google Sheets.")

    # 1 ------------------------------------------------------------
    doc.add_heading("1. The problem", level=1)
    para(doc, "The classifier is supposed to tell Arabica from Robusta by looking at a leaf. Every attempt so far has "
              "run into the same failure, called ", ("shortcut learning", "b"),
         ": a model learns whatever difference in the photos is easiest, not necessarily the leaf. If something "
         "unrelated to the leaf also differs between the two groups of photos (the camera, the day, the background), "
         "it learns that instead. It then scores well in testing and fails on any new photo where that shortcut is absent.")
    para(doc, "The shortcuts found so far:")
    table(doc, ["Attempt", "What the model actually learned", "Result"], [
        ["Public datasets (Arabica from Brazil/Kenya, Robusta from Ecuador)", "Which dataset a photo came from",
         "100% in testing, 0% on unseen Arabica photos"],
        ["First on-site batch", "File type (Arabica .JPG, Robusta .HEIC)", "Fixed by re-encoding every photo"],
        ["First on-site batch", "A hand holding the leaf (mostly in Robusta photos)", "Fixed by cropping"],
        ["First on-site batch", "Shooting style (Arabica wide and bright, Robusta close and dark)",
         "Colour alone scored 98.6%; batch reshot"],
        ["Reshoot, iPhone XR only", "Mostly clean", "68%, but only on that phone"],
        ["Multi-phone batch (624 photos)", "Which phone took the photo", "Worse than a coin flip on a new phone"],
        ["After rebalancing phones", "Phone shortcut gone, nothing learned in its place", "About 50% (a coin flip) on a new phone"],
    ], [2.1, 2.4, 2.0])
    para(doc, ("Why the phone matters. ", "b"),
         "Each phone processes photos differently (colour tone, sharpening, contrast). That is harmless as long as "
         "every phone shoots both varieties under the same conditions. It becomes a shortcut when a phone, or a day, "
         "lines up with one variety. In the current data almost every phone shot Arabica and Robusta on different "
         "days, so day (weather, light, which trees, how the photographer framed the leaf) still lines up with the "
         "variety. Only the iPhone XR's single session (100 photos) has both varieties shot together.")

    # 2 ------------------------------------------------------------
    doc.add_heading("2. Starting point (before this round of work)", level=1)
    bullet(doc, ("Deployed model: ", "b"), "trained on iPhone XR photos only. 68% on its own phone; about 51% (a coin flip) "
                                            "on phones it never saw, and it predicts Arabica about 90% of the time there.")
    bullet(doc, ("Leave-one-phone-out (LOPO) score: ", "b"), "about 0.50. This is the honest measure: train on some phones, "
                                                              "test on a phone the model never saw.")
    bullet(doc, ("Why the app still produces correct records: ", "b"),
           "the paper's confirm-or-correct step (Objective 3). The model only suggests; the farmer confirms.")

    # 3 ------------------------------------------------------------
    doc.add_heading("3. What was done, step by step", level=1)

    doc.add_heading("3.1 Fact-check of the research plan against the paper", level=2)
    para(doc, "An earlier research plan was checked against the capstone paper and the project notes before acting on it. "
              "Its numbers were accurate. Corrections that shaped everything after:")
    bullet(doc, ("Day confound. ", "b"), "The plan did not mention that most phones shot the two varieties on different days. "
                                         "This turned out to be the main remaining problem.")
    bullet(doc, ("Tree IDs from GPS are not possible. ", "b"),
           "The iPhone 12 mini (the largest group) recorded no GPS; 100 more photos have invalid GPS; and all trees "
           "sit within about 15 m, below phone GPS accuracy.")
    bullet(doc, ("The vivo test set was partly seen before. ", "b"),
           "It was used in earlier audits and in one non-deployed model. It is held out from all work from now on, "
           "and that earlier exposure should be disclosed.")
    bullet(doc, ("The paper names ResNet-18 and MLflow. ", "b"),
           "Other model families are diagnostics only; a deployed alternative would be a disclosed deviation.")
    bullet(doc, ("The paper supports the shape cue. ", "b"),
           "Subroto (2024), as cited: Arabica leaves are smaller and smoother with pointed tips; Robusta leaves are "
           "larger and coarser with wavy margins.")

    doc.add_heading("3.2 Can colour and lighting normalisation remove the fingerprint? (P-001)", level=2)
    para(doc, ("Why: ", "b"), "if each phone's and day's look could be normalised away, the model could no longer use it.")
    para(doc, ("What: ", "b"), "12 per-image techniques (white balance, contrast equalisation (CLAHE), histogram matching, "
                               "Retinex, grayscale and combinations) applied identically to every photo. Each was scored on four probes:")
    table(doc, ["Score", "Question it answers", "Better is"], [
        ["Session", "Can a model tell which phone + date a photo came from (same variety only)? 0 = no, 1 = perfectly.", "Lower"],
        ["Day", "Same, but within one phone and one variety (iPhone 12 mini Robusta, three dates). Pure day/lighting.", "Lower"],
        ["Leaf", "Arabica vs Robusta on the iPhone XR photos, the only same-session set. 0.50 = coin flip.", "Higher"],
        ["LOPO", "Arabica vs Robusta on a phone never seen in training (XR / 12 mini / 15).", "Higher"],
    ], [0.9, 4.6, 1.0])
    para(doc, ("Pass rule, written before running: ", "b"),
         "session score drops by at least 0.15, and the leaf score drops by no more than 0.05.")
    if p001:
        b = p001[0]
        best_s = min(p001, key=lambda r: r["session"])
        best_d = min(p001, key=lambda r: r["day"])
        best_l = max(p001, key=lambda r: r["leaf"])
        para(doc, ("Result: no technique passed. ", "b"),
             f"Session score {b['session']:.2f} at baseline; the best was {best_s['session']:.2f} ({best_s['variant']}). "
             f"The day score did fall, from {b['day']:.2f} to {best_d['day']:.2f} ({best_d['variant']}), and the leaf score "
             f"held or improved (best {best_l['leaf']:.2f}, {best_l['variant']}). LOPO stayed near 0.50 for every technique.")
    para(doc, ("Why: ", "b"), "picture grids showed the sessions differ in what is in the photo, not just its colour: bare dirt and "
                              "shoes in one session's backgrounds, tight framing in another, rain-wet leaves in some. "
                              "No colour or lighting correction can remove a pair of shoes.")
    ref(doc, "sheet “Preprocessing Probe”, run P-001; pictures in experiments/preprocess_probe/sheets/.")

    doc.add_heading("3.3 Housekeeping", level=2)
    para(doc, "Duplicates and superseded files were removed from the AI workspace after checking that every deleted photo "
              "exists, byte for byte, in the original Downloads folders. The public-dataset model was deleted. Scripts from "
              "the public-dataset and first-batch attempts were moved to ai/archive/ (with a README) as a record of those attempts. "
              "No public-dataset photos remain anywhere.")

    doc.add_heading("3.4 Photo quality screening (Q-001)", level=2)
    para(doc, "Every photo was measured for blur and exposure, using the same rule for every photo. Thresholds were chosen "
              "from picture grids that hid the variety and phone; the balance between varieties was checked only afterwards.")
    bullet(doc, "Exposure is fine on every photo.")
    bullet(doc, "Only 3 photos are truly out of focus and were excluded (1 Arabica, 2 Robusta).")
    bullet(doc, ("A stricter blur filter would have created a new bias: ", "b"),
           "the blur score also measures leaf texture, and Robusta scores lower, so a stricter cut would have removed "
           "20% of Robusta but only 12% of Arabica.")
    ref(doc, "sheet “Run Log”, run Q-001; list in annotations/excluded_photos.csv.")

    doc.add_heading("3.5 Hand-drawn leaf boxes", level=2)
    para(doc, ("Why: ", "b"), "cutting each photo down to its leaf removes most of the background that makes sessions recognisable. "
                              "A loose box was chosen over tracing the leaf outline: a box never touches the leaf, so the tips and "
                              "wavy margins (the cues the paper names) cannot be clipped.")
    para(doc, ("How: ", "b"), f"one person drew a snug box around the main leaf in all {n_boxed} photos using a small desktop tool. "
                              "The tool never showed the variety, phone or folder, and served the photos in a shuffled order, so "
                              "the boxes could not drift between Arabica and Robusta. A fixed margin is added by software, "
                              "identically for every photo. Instead of deleting problem photos, they were flagged:")
    table(doc, ["Key", "Flag", "Arabica", "Robusta"], [
        ["T", "Tip of the leaf cut off by the photo edge", f"{flags['Arabica']['tip_cut']:.0%}", f"{flags['Robusta']['tip_cut']:.0%}"],
        ["B", "Base / stalk end cut off", f"{flags['Arabica']['base_cut']:.0%}", f"{flags['Robusta']['base_cut']:.0%}"],
        ["O", "Finger, hand, shoe or clothing inside the box", f"{flags['Arabica']['object_in_box']:.0%}", f"{flags['Robusta']['object_in_box']:.0%}"],
        ["W", "Wet leaf / water droplets", f"{flags['Arabica']['wet']:.0%}", f"{flags['Robusta']['wet']:.0%}"],
        ["S", "Hard-edged shadow over a quarter or more of the leaf", f"{flags['Arabica']['shadow']:.0%}", f"{flags['Robusta']['shadow']:.0%}"],
        ["U", "Unusable (no single clear leaf, too much missing)", "", f"{n_unusable} photos in total"],
    ], [0.5, 3.6, 1.2, 1.2])
    para(doc, ("What the flags showed: ", "b"),
         "cut-off tips follow the photographer, not the variety (iPhone 12 mini shots cut the tip almost every time, vivo "
         "almost never). Wetness is concentrated on the iPhone XR day, and more Robusta than Arabica were wet there "
         "(78% vs 49%). On the iPhone 15, the flags alone predict the variety fairly well, because its Robusta photos "
         "have far more cut-off tips and shadows.")
    ref(doc, "boxes and flags in annotations/leaf_boxes.csv; per-session flag balance in sheet “Findings”.")

    doc.add_heading("3.6 Do leaf crops remove the shortcut? (C-001)", level=2)
    para(doc, "The same four probes as P-001, on photos cut to the leaf box plus an 8% margin and padded to a square with neutral "
              "grey (never stretched or trimmed, so the leaf's shape is untouched). Same pass rule.")
    if c001:
        rs = c001["results"]
        rows = [[r["variant"], f3(r["session"]), f3(r["day"]), f3(r["leaf"]), f3(r["lopo"]), f3(r["xr_wet_split"]["dry"]["bacc"])]
                for r in rs]
        table(doc, ["Variant", "Session", "Day", "Leaf", "LOPO", "Leaf, dry only"], rows, [2.5, 0.75, 0.7, 0.7, 0.7, 1.15])
        para(doc, ("Result: no variant passed the pre-declared rule, ", "b"),
             "but cropping is the first change that moved the new-phone (LOPO) score at all: from about 0.51 to 0.55-0.59. "
             "The leaf signal is real rather than wetness: dry iPhone XR photos alone still score about 0.80-0.84. "
             "The session score probably cannot reach zero by preprocessing, because each session photographed different "
             "trees, so the leaves themselves differ between sessions. LOPO is therefore the main measure from here on.")
        para(doc, ("Caution: ", "b"), "the best variant was picked out of seven, using only three test phones. "
                                      "Treat it as a lead to confirm on new photos, not a proven result.")
    ref(doc, "sheet “Leaf Crop Probe”, run C-001; pictures in experiments/crop_probe/sheets/.")

    doc.add_heading("3.7 Real ResNet-18 training on crops (T-001)", level=2)
    para(doc, "The probes above use a shortcut to save time (a fixed network plus a simple classifier). This step trains "
              "ResNet-18 itself, the way the deployed model is made, to see whether the crop's gain survives real training.")
    table(doc, ["Setup", "Input", "What is trained"], [
        ["A (reference)", "Full photo", "Last layer only: the deployed model's recipe"],
        ["B", "Leaf crop + white balance + CLAHE", "Last layer only (only the input changes from A)"],
        ["C", "Leaf crop + white balance + CLAHE", "Last block + last layer (only the training changes from B)"],
    ], [1.2, 2.6, 2.7])
    para(doc, ("Rules, written before running: ", "b"),
         "each setup is trained 9 times (3 random seeds × 3 held-out phones). A setup beats the previous one only if its "
         "mean is at least 0.05 higher and its worst seed beats the other's best seed. While training, the crop box is "
         "randomly jiggled (margin 4-14%, small shifts) so the model does not depend on a perfect box; this prepares for an "
         "automatic leaf detector later. The vivo photos are not used.")
    if t001 and "summary" in t001:
        s = t001["summary"]
        rows = []
        for name, v in s.items():
            pp_ = v["per_phone"]
            rows.append([name, f"{v['mean']:.2f}", f"{min(v['seed_means']):.2f}-{max(v['seed_means']):.2f}",
                         f"{pp_['XR']:.2f} / {pp_['12mini']:.2f} / {pp_['15']:.2f}", f"{v['pred_robusta']:.0%}",
                         {True: "Yes", False: "No"}.get(v.get("beats_previous"), "-")])
        table(doc, ["Setup", "LOPO mean", "Seed range", "XR / 12 mini / 15", "Predicts Robusta", "Beats previous?"],
              rows, [2.0, 0.8, 0.9, 1.3, 0.8, 0.7])
        para(doc, ("Sanity checks: ", "b"),
             f"the training code memorised 32 photos perfectly (train accuracy {t001['overfit']['train_acc']:.0%}), "
             "the training loss falls every run, and trainable parameters and speed are logged per run.")
    else:
        para(doc, ("Status: running. ", "b"), "Results will appear here and in the Excel log (run T-001) when it finishes.", italic=True)
    ref(doc, "sheet “Training Runs” and “Run Log”, run T-001 (once complete).")

    t002 = load_json(EXP / "train_retinex" / "results.json")
    doc.add_heading("3.8 Does Retinex lighting removal beat the winner? (T-002)", level=2)
    para(doc, "Retinex removed the most day-to-day lighting signal in the probe (day score 0.33 vs 0.47), so it was trained for real "
              "against T-001's winner, with the same rule. The winner (B) was re-run unchanged as the reference: it reproduced "
              "T-001's results exactly, run for run, so the comparison is not affected by run-to-run noise.")
    if t002 and "summary" in t002:
        rows = []
        for name, v in t002["summary"].items():
            pp_ = v["per_phone"]
            rows.append([name, f"{v['mean']:.3f}", f"{min(v['seed_means']):.3f}-{max(v['seed_means']):.3f}",
                         f"{pp_['XR']:.2f} / {pp_['12mini']:.2f} / {pp_['15']:.2f}",
                         {True: "Yes", False: "No"}.get(v.get("beats_previous"), "-")])
        table(doc, ["Setup", "LOPO mean", "Seed range", "XR / 12 mini / 15", "Beats B?"], rows, [2.6, 0.8, 1.0, 1.4, 0.7])
        para(doc, ("Result: neither Retinex variant passed. ", "b"),
             "Retinex alone came out slightly ahead (+0.017), but its seeds overlap B's, so it is not a demonstrated improvement; "
             "adding grayscale made it slightly worse. Removing more of the day's lighting did not translate into better accuracy "
             "on unseen phones, which fits the earlier finding that what remains of the day signal is mostly not lighting "
             "(different trees, wet leaves, framing). White balance + CLAHE stays the chosen normalisation.")
    ref(doc, "sheet “Training Runs T-002” and “Run Log”, run T-002.")

    f001 = load_json(EXP / "train_flags" / "results.json")
    doc.add_heading("3.9 Do the boxing flags matter for training? (F-001)", level=2)
    para(doc, "The current winner was retrained three more times, each time leaving one kind of flagged photo out of the "
              "training set: cut-off tips, objects in the box, and wet leaves. Every held-out phone was still tested on all its "
              "photos, so each variant faced the identical test. Before running, the tip-cut variant was marked as reported only: "
              "with the iPhone 15 held out, only 11 training photos have a complete tip, too few to learn from. This run was on "
              "the GPU; the reference reproduced the CPU results exactly.")
    if f001 and "summary" in f001:
        rows = []
        for name, v in f001["summary"].items():
            pp_ = v["per_phone"]
            verdict = {True: "Yes", False: "No", None: "Not judged"}.get(v.get("beats_previous"), "-")
            rows.append([name, f"{v['mean']:.3f}", f"{min(v['seed_means']):.3f}-{max(v['seed_means']):.3f}",
                         f"{pp_['XR']:.2f} / {pp_['12mini']:.2f} / {pp_['15']:.2f}", verdict])
        table(doc, ["Setup", "LOPO mean", "Seed range", "XR / 12 mini / 15", "Beats reference?"], rows, [2.6, 0.8, 1.0, 1.4, 0.8])
        para(doc, ("Result: leaving flagged photos out never helped. ", "b"),
             "Every variant scored slightly below the reference, within seed-to-seed variation. Removing photos with fingers or "
             "wet leaves costs more in lost training data than it gains in cleanliness. The flags remain useful for diagnosis "
             "(section 3.5) but are not a reason to exclude photos; all usable photos stay in training.")
    ref(doc, "sheet “Training Runs F-001” and “Run Log”, run F-001.")

    t003 = load_json(EXP / "train_mask" / "results.json")
    doc.add_heading("3.10 Padded leaf masks (S-001, C-002, T-003)", level=2)
    para(doc, ("Why: ", "b"), "the box crop still leaves background in its corners, and about a fifth of boxes contain a finger, "
                              "shoe or clothing. Tracing the leaf's outline and greying out everything beyond it should remove both.")
    para(doc, ("How: ", "b"), "Segment Anything (a pretrained segmentation model) traced the leaf inside each hand-drawn box. Its "
                              "outlines were cleaned by a fixed rule (keep the leaf, drop background specks, fill holes) and grown "
                              "outward by 3% of the box size, so an outline that is slightly off still keeps the tip and wavy edges. "
                              "A person then reviewed every one of the 682 masks, blind to variety and phone: 503 accepted, 179 "
                              "rejected (outline ran onto a neighbouring leaf, or cut into the leaf). Rejected photos stay box crops. "
                              "Reject rates were equal between varieties (21%) once the one session not used in training is set aside.")
    para(doc, ("Probe (C-002): passed its pre-declared gate. ", "b"),
         "Fingers, shoes and clothing became much harder to detect from the image (0.70 to 0.60) while the leaf signal held. "
         "A bug was found and fixed before training: greying out before colour normalisation tinted the grey surround "
         "differently in every photo, a new clue the masking itself had created. The final pipeline normalises exactly as the "
         "box crop does (leaf pixels verified identical) and only then greys out the surround.")
    if t003 and "summary" in t003:
        rows = []
        for name, v in t003["summary"].items():
            pp_ = v["per_phone"]
            rows.append([name, f"{v['mean']:.3f}", f"{min(v['seed_means']):.3f}-{max(v['seed_means']):.3f}",
                         f"{pp_['XR']:.2f} / {pp_['12mini']:.2f} / {pp_['15']:.2f}",
                         {True: "Yes", False: "No", None: "Not judged"}.get(v.get("beats_previous"), "-")])
        table(doc, ["Setup", "LOPO mean", "Seed range", "XR / 12 mini / 15", "Beats box crop?"], rows, [2.6, 0.8, 1.0, 1.4, 0.8])
        para(doc, ("Result (T-003): masks made the model worse, ", "b"),
             "consistently: every masked seed scored below every box-crop seed (0.511 vs 0.549). The likely reason is that the "
             "background inside the box is not only noise: it is mostly other leaves of the same plant, which carry real "
             "variety information, and the padding band's outline gives the classifier an unnatural edge to attend to. "
             "Removing more of the scene removed useful signal along with the shortcuts. The box crop remains the chosen input.")
    ref(doc, "sheet “Training Runs T-003” and “Run Log”, runs S-001, C-002, T-003; masks in annotations/leaf_masks/, "
             "review in annotations/mask_review.csv.")

    t004 = load_json(EXP / "train_align" / "results.json")
    doc.add_heading("3.11 Leaf alignment: every tip pointing up (C-003, T-004)", level=2)
    para(doc, ("Why: ", "b"), "photographers held and framed leaves differently (tip up, tip down, tilted). Rotating every leaf "
                              "the same way removes that habit from the photos.")
    para(doc, ("How: ", "b"), "each leaf's long axis came from its traced outline. Which end is the tip was first guessed automatically "
                              "(the end with less leaf area), but that guess agreed with a person only 69% of the time, far below the "
                              "95% gate set in advance, so a person labelled the tip end of all 682 leaves instead (one keypress each; "
                              "each leaf shown randomly either way up so the automatic guess could not influence the answer; variety "
                              "and phone hidden). Where both ends were cut off by the photo (408 leaves, evenly split: 203 Arabica, 205 "
                              "Robusta), the tip was judged from the midrib, which thins toward the tip. No leaf was left undecided. "
                              "Only the rotation changes compared with the current best input.")
    if t004 and "summary" in t004:
        rows = []
        for name, v in t004["summary"].items():
            pp_ = v["per_phone"]
            rows.append([name, f"{v['mean']:.3f}", f"{min(v['seed_means']):.3f}-{max(v['seed_means']):.3f}",
                         f"{pp_['XR']:.2f} / {pp_['12mini']:.2f} / {pp_['15']:.2f}",
                         {True: "Yes", False: "No", None: "Not judged"}.get(v.get("beats_previous"), "-")])
        table(doc, ["Setup", "LOPO mean", "Seed range", "XR / 12 mini / 15", "Beats box crop?"], rows, [2.6, 0.8, 1.0, 1.4, 0.8])
        para(doc, ("Result: no demonstrated gain. ", "b"),
             "The probe passed its gate (leaf signal unchanged), and real training came out level with the box crop (+0.007, "
             "inside seed-to-seed variation). Leaf orientation was not what limited the model. The box crop stays unrotated.")
    ref(doc, "sheet “Training Runs T-004” and “Run Log”, runs C-003, T-004; labels in annotations/tip_labels.csv.")

    doc.add_heading("3.12 Glare reduction (G-001)", level=2)
    para(doc, ("Why: ", "b"), "shine and water droplets differ between sessions (rain, sun), and wet leaves were unevenly split "
                              "between the varieties on one day.")
    para(doc, ("How: ", "b"), "near-white, colourless highlight pixels had their brightness compressed (no texture painted in or "
                              "copied), applied before the usual normalisation. Settings were fixed before any result. Because this step "
                              "alters the leaf's surface, it had the strictest gate: a person compared 30 random leaves, original and "
                              "processed side by side, and marked whether the leaf looked the same apart from a slight brightness "
                              "difference; 3 or more marked different would reject the step. The first version of the review labelled "
                              "the processed side “shine softened”, which told the reviewer what to expect; it was restarted "
                              "blind (labels LEFT and RIGHT only, processed side random per leaf) and its three earlier answers discarded.")
    para(doc, ("Result: rejected at the visual gate, 9 of 30 marked different. ", "b"),
         "Compressing the brightest pixels turned crisp highlights into flatter, milky patches, which read as a different "
         "surface, not a dimmer one. Since the step failed its gate, it was not trained. Texture is one of the cues the paper "
         "names, so a step that visibly changes it is not acceptable.")
    ref(doc, "“Run Log”, run G-001; answers in annotations/glare_review.csv.")

    doc.add_heading("3.13 Choosing what to try next: how others trained ResNet-18 (L-001)", level=2)
    para(doc, ("Why: ", "b"), "preprocessing was exhausted (3.8 to 3.12), and the photo session planned for 3 October did not "
                              "happen because a needed team member was absent. Before spending GPU time on guesses, published "
                              "ResNet-18 work was read to see how others trained it on small leaf datasets and what we have not yet tried.")
    para(doc, ("How: ", "b"), "the paper's own ResNet-18 source, Afifi et al. (2021), came first, since the paper is the spec. Its "
                              "numbers were checked against its tables and its training recipe compared with ours line by line. "
                              "Then wider evidence was searched: what happens to plant models on photos from new conditions, how "
                              "to fine-tune with few photos, and whether ResNet-18 weights trained on plant photos exist. Nothing "
                              "was trained, and the vivo photos were not touched.")

    para(doc, ("Finding 1: the paper's 78.86% is not a ResNet-18 number. ", "b"),
         "The paper says ResNet-18 went from 61.23% at 5 photos per class to 78.86% at 50 on mobile-phone coffee leaves. "
         "In Afifi's Table 7 (the paper reports error; accuracy = 100 minus error):")
    table(doc, ["Backbone (plain linear head)", "5 per class", "25 per class", "50 per class"], [
        ["ResNet-18", "61.23%", "74.12%", "76.92%"],
        ["ResNet-34", "63.30%", "75.50%", "78.86%"],
        ["ResNet-50", "65.72%", "77.44%", "80.56%"],
    ], [2.6, 1.2, 1.2, 1.2])
    para(doc, "So 78.86% belongs to ResNet-34; ResNet-18's figure is 76.92%. The task also differs from ours: six classes of "
              "coffee disease (healthy plus five), not two varieties, with training and test photos drawn at random from "
              "the same 1,747-photo pool, so the same phones and conditions appear on both sides. That is a same-pool score, "
              "not an unseen-phone score, and it is not a like-for-like target for our leave-one-phone-out measure. Their "
              "coffee photos are Esgario et al.'s Brazilian Arabica set, the same family of public data whose shortcuts sank "
              "our first model (section 1). Other studies show the same gap: a PlantVillage model scored 99.35% on its own "
              "kind of photos and 31.4% on field photos (Mohanty et al., 2016), and PlantVillage photos can be classified "
              "well above chance from background pixels alone (Noyan, 2022). This was flagged to the team, who decided (4 October) to leave the paper's sentence as it is.")

    para(doc, ("Finding 2: their recipe and ours differ mainly in the starting point. ", "b"))
    table(doc, ["Step", "Afifi et al. (2021)", "Ours (T-001, current best)"], [
        ["Starting weights", "ImageNet, then the whole network re-trained on a large plant dataset (PlantVillage; Adam 1e-4, 30 epochs)",
         "ImageNet only"],
        ["Training on the target photos", "Backbone frozen, new linear head", "Same"],
        ["Head optimiser", "SGD 0.01, momentum 0.9, weight decay 1e-3, 100 epochs", "Adam 1e-3, 15 epochs"],
        ["Augmentation", "Horizontal and vertical flip, rotation 0-30°, colour 0.1 (stated for the source training; "
                         "the coffee fine-tune's is not stated)", "Horizontal flip, colour 0.2, crop jitter"],
        ["Evaluation", "Random photos from the same pool, 100 repeats", "Leave-one-phone-out, 3 seeds"],
    ], [1.5, 2.6, 2.4])
    para(doc, "Their best method was the simplest one, and it is ours: a frozen backbone with a plain linear head. Their "
              "cosine head (66.66% for ResNet-18 at 50 per class) and metric learning (triplet 73.92%, DAML 76.14%) did no "
              "better on coffee. What we lack is the plant-trained starting point.")

    para(doc, ("How candidates were chosen. ", "b"), "An idea was kept only if it met all of these:")
    for text in [
        "It keeps ResNet-18, the architecture the paper names (3.1).",
        "It targets the real failure, accuracy on a phone the model never saw, not same-pool accuracy.",
        "It needs no new photos, and it leaves the vivo test set untouched.",
        "It can be tested under the usual rules: pass rule written first, 3 seeds, leave-one-phone-out.",
        "It does not repeat something already tried and found to be inside the noise.",
        "The app can use it on a farmer's photo without extra steps for the farmer.",
    ]:
        bullet(doc, text)

    para(doc, ("Chosen, in order: ", "b"))
    table(doc, ["#", "Idea", "Why", "Evidence"], [
        ["1", "Plant-trained ResNet-18 weights (PlantNet-300K) in place of ImageNet",
         "Closest match to Afifi's main difference. Trained on about 300,000 phone photos of plants taken by the "
         "public in real conditions, much closer to ours than PlantVillage. Same architecture, so the app is unchanged.",
         "Afifi 2.2; PlantNet-300K (Garcin et al., 2021); weights file resnet18_weights_best_acc.tar, 94 MB, available"],
        ["2", "Vertical flip and rotation while training",
         "Part of Afifi's recipe and not yet in ours. A leaf crop is still a leaf when flipped or turned, so the label stays "
         "true. Expected to be small: tip-up alignment (T-004) gave nothing.",
         "Afifi 2.2"],
        ["3", "Test-time augmentation",
         "Average the prediction over a few flips and crop margins of the same photo. No retraining; reported to help most "
         "when test photos differ from training photos, which is our case.",
         "Few-shot fine-tuning study (arXiv 2205.07874)"],
        ["4", "Higher input resolution (e.g. 320 instead of 224 pixels)",
         "Wavy margins and coarse texture, the paper's named cues, are fine details that shrinking the photo may blur.",
         "Paper (Subroto, 2024) for the cues"],
    ], [0.3, 1.7, 3.0, 1.5])

    para(doc, ("Ruled out, and why: ", "b"))
    for parts in [
        (("Larger ResNets (34, 50). ", "b"), "About 2-4 points better in Afifi, but the paper names ResNet-18; using one would be a disclosed deviation."),
        (("PlantVillage as the plant dataset. ", "b"), "It is what Afifi used, but its photos are lab shots on plain backgrounds with a known background bias."),
        (("Full fine-tuning. ", "b"), "Training layer4 already memorised the photos (T-001), and the few-shot study finds a linear head better when photos are few."),
        (("Heavier augmentation in general. ", "b"), "Heavy phone-like augmentation in the 09-27 audit stayed inside the noise, and stronger augmentation is not automatically better."),
        (("Cosine heads and metric learning. ", "b"), "No better than a plain head on coffee in Afifi (Finding 2)."),
    ]:
        bullet(doc, *parts)
    para(doc, ("Needs a team decision: averaging over several leaves per tree. ", "b"),
         "Plant identification apps such as Pl@ntNet combine several photos of the same plant, and the next photo round "
         "already groups photos by tree, so this could be scored. It is probably the largest real-world gain, but it "
         "changes the paper's one-leaf-photo flow, so it is not planned without agreement.")
    ref(doc, "“Run Log” and “Findings”, run L-001.")

    doc.add_heading("3.14 Testing the chosen ideas (B-001, C-004, T-005 to T-007)", level=2)
    para(doc, ("How: ", "b"), "each idea from 3.13 was tested the usual way: a quick probe first where one makes sense, "
                              "then real training against the current best (box crop + gray-world + CLAHE, last layer "
                              "only, 0.549), re-run alongside every time, with the rule written into the script first. "
                              "The reference reproduced exactly in every run, which also confirmed that the code added "
                              "for these options left the existing setup unchanged.")
    b001 = load_json(EXP / "backbone_probe" / "results.json")
    c004 = load_json(EXP / "resolution_probe" / "results.json")
    if b001 and c004:
        im, pn = b001["results"]
        rows = [["ImageNet weights, 224 px (current)", f3(im["leaf"]), f3(im["session"]), f3(im["lopo"]), "-"],
                ["PlantNet-300K weights (B-001)", f3(pn["leaf"]), f3(pn["session"]), f3(pn["lopo"]),
                 "Go" if b001["go"] else "Stop: clearly worse"]]
        for r in c004["results"][1:]:
            rows.append([f"ImageNet weights, {r['size']} px (C-004)", f3(r["leaf"]), f3(r["session"]), f3(r["lopo"]),
                         ("Go" if c004["go"] else "Stop") if r["size"] == 320 else "Reported only"])
        para(doc, ("Probes. ", "b"), "Frozen features, as in 3.6. A probe only screens out an idea that is clearly worse "
                                     "(more than 0.05 below the current input on the leaf or the leave-one-phone-out score).")
        table(doc, ["Input", "Leaf (XR)", "Session (lower is better)", "Leave-one-phone-out", "Probe verdict"], rows,
              [2.4, 0.8, 1.2, 1.2, 1.0])
        para(doc, "The plant-trained weights separated the varieties slightly better within one phone, but every held-out "
                  "phone dropped below chance (0.47-0.48). Knowing plants in general did not help with what actually limits "
                  "us, the phone and day differences, so they were not trained further. A larger input showed more leaf "
                  "detail but also more session detail, as expected, since it sharpens everything in the photo.")
    rows = []
    for run_id, folder, label in (("T-005", "train_tta", "Test-time augmentation (6 views averaged)"),
                                  ("T-006", "train_resolution", "320 px input"),
                                  ("T-007", "train_geoaug", "Vertical flip + rotation within ±30°")):
        d = load_json(EXP / folder / "results.json")
        if d and "summary" in d:
            ref_, new = list(d["summary"].values())
            rows.append([f"{label} ({run_id})", f"{new['mean']:.3f}", f"{new['mean'] - ref_['mean']:+.3f}",
                         f"{min(new['seed_means']):.3f}-{max(new['seed_means']):.3f}", f"{new['pred_robusta']:.0%}",
                         "Yes" if new.get("beats_previous") else "No"])
    if rows:
        para(doc, ("Real training. ", "b"), "Reference: 0.549 (seeds 0.538-0.565), predicting Robusta 42% of the time.")
        table(doc, ["Change", "LOPO mean", "vs reference", "Seed range", "Predicts Robusta", "Passes the rule?"], rows,
              [2.4, 0.8, 0.8, 1.0, 0.9, 0.8])
    para(doc, ("Result: none passed. ", "b"),
         "Averaging several views at test time and a larger input made no real difference. Vertical flip + rotation, the "
         "one change taken straight from Afifi et al.'s recipe, gave the most consistent gain: all three seeds came out "
         "above the reference's best seed, and the model stopped leaning towards Arabica. At +0.03 it is still short of "
         "the +0.05 rule, so it is not adopted on this evidence. The team agreed (4 October) to re-test it on the next "
         "photo round as a step written into the round-2 script beforehand (3.16), which is a fresh test on new photos, "
         "not a second look at these. Together with 3.8 to 3.12, these results support the same conclusion: the photos, "
         "not the training recipe, are the limit.")
    ref(doc, "“Run Log” runs B-001, C-004; sheets “Training Runs T-005”, “T-006”, “T-007”.")

    det = load_json(EXP / "leaf_detector" / "results.json")
    t008 = load_json(EXP / "train_yolo" / "results.json")
    doc.add_heading("3.15 Automatic leaf boxes: a leaf detector (D-001, T-008)", level=2)
    para(doc, ("Why: ", "b"), "the best classifier input is the leaf crop (3.7), so the app has to crop a farmer's photo the "
                              "same way, without a person drawing the box. The same detector can also pre-box the next "
                              "photo round, so boxing becomes checking. It is an addition to the paper, which names only "
                              "ResNet-18, and must be disclosed; the paper's own review cites BrewQen using YOLOv5 on coffee leaves.")
    para(doc, ("How: ", "b"), "a small YOLO model (yolo11n, one class, “leaf”; it never sees the variety) trained on the "
                              "hand-drawn boxes, with fixed settings that were not tuned. vivo photos were left out, as for "
                              "everything else. Like the classifier, it was tested on a phone it never saw: one detector per "
                              "held-out phone. The rule, written first: median overlap with the hand box (IoU) of at least "
                              "0.85, and at least 90% of photos whose crop (detector box + the usual 8% margin) still contains "
                              "95% or more of the hand-boxed leaf, since a crop that cuts off the tip loses one of the paper's cues.")
    if det:
        sm = det["summary"]
        table(doc, ["Held-out phone", "Median IoU", "Crop keeps the leaf"],
              [[h, f"{v['median_iou']:.2f}", f"{v['coverage_ok']:.0%}"] for h, v in sm["per_phone"].items()]
              + [["All three", f"{sm['median_iou']:.2f}", f"{sm['coverage_ok']:.0%}"]], [2.0, 1.2, 1.6])
        para(doc, (f"Result: the detector {'passes' if sm['passed'] else 'does not pass'} its rule. ", "b"),
             f"Arabica {sm['by_class']['arabica']['median_iou']:.2f} and Robusta {sm['by_class']['robusta']['median_iou']:.2f} "
             f"median IoU, so it does not box one variety better than the other. "
             f"It found no leaf in {sm['not_found']} photo(s).")
        para(doc, ("Visual check of the misses. ", "b"),
             "All 8 crops that lost part of the leaf were iPhone 15 photos, and they share one pattern: the detector boxed "
             "the lower part of the frame, once a different leaf, otherwise the right leaf's lower half with the tip cut "
             "off. It seems to have learned that leaves usually sit low in the frame, as in the iPhone 12 mini photos "
             "whose tips run off the top. So a person should still check boxes, in the app (a confirm-the-box step) and "
             "when pre-boxing; photos of whole, centred leaves in the next round should also correct the habit when the "
             "detector is retrained.")
    if t008 and "summary" in t008:
        ref_, y1 = list(t008["summary"].values())
        para(doc, ("Classifier check (T-008). ", "b"),
             f"The classifier was trained on hand boxes and tested on the detector's boxes, as the app would work. Rule, "
             f"written first: no more than 0.03 worse than testing on hand boxes. Result: {y1['mean']:.3f} vs "
             f"{ref_['mean']:.3f} ({y1['mean'] - ref_['mean']:+.3f}), so it "
             f"{'passes: automatic crops lose nothing measurable.' if y1.get('beats_previous') else 'fails: automatic crops cost accuracy.'}")
    ref(doc, "“Run Log” runs D-001, T-008; boxes in annotations/yolo_boxes_lopo.csv.")

    doc.add_heading("3.16 Ready for the next photo round", level=2)
    para(doc, "The photo session of 3 October did not happen (a needed team member was absent) and was moved to about "
              "6 October. Everything for the round is written and dry-run on stand-in data built from old photos, so the "
              "days after the shoot are running scripts, not writing them:")
    bullet(doc, ("Intake (prepare_round2.py). ", "b"), "Phone from the photo's own data, never from folder names; variety and "
                                                       "tree from folder names; the adviser's identification of unlabelled trees "
                                                       "from a sheet filled in before any test. It refuses to let a vivo test "
                                                       "tree into training, and warns about any phone and date that has only "
                                                       "one variety (the day shortcut).")
    bullet(doc, ("Boxing (leaf_detector.py prebox, then box_leaves.py round2). ", "b"),
           "The final detector (trained on every non-vivo photo) draws a box on each new photo; the boxing tool shows it, "
           "Enter accepts it and dragging redraws it, so boxing becomes checking. Each saved box records whether it is "
           "the detector's, unchanged.")
    bullet(doc, ("Development check (train_round2.py dev). ", "b"),
           "Every split keeps whole trees on one side and holds out a phone. Two steps, decided before any new photo "
           "exists: whether adding the old photos helps (kept only if no worse), then whether vertical flip + rotation "
           "helps (kept only if better with every seed above the current recipe's best).")
    bullet(doc, ("Model comparison (train_round2.py models). ", "b"),
           "The adviser's comparison of other models (3.17) repeated on the new photos with the same splits; another "
           "model is worth full training only if it beats ResNet-18 by 0.05 on average and on every held-out phone.")
    bullet(doc, ("Final vivo test (train_round2.py test). ", "b"),
           "Refuses to run until the pass bar is written down, and refuses to run twice. The bar was agreed and "
           "written on 4 October: balanced accuracy at least 0.70, with the lower end of its 95% interval above 0.60 "
           "(interval from resampling whole trees). Also scored on the old vivo photos as a harder check.")
    ref(doc, "experiments/vivo_test/acceptance.json (the bar).")

    doc.add_heading("3.17 Are other AI models better than ResNet-18? (M-001)", level=2)
    para(doc, ("Why: ", "b"), "the research adviser asked (6 October) for other AI models that may suit the task better than "
                              "ResNet-18. The paper names ResNet-18, so switching would be a change to the paper; the "
                              "question here is whether the evidence supports one.")
    para(doc, ("What the literature says. ", "b"))
    bullet(doc, ("Coffee-leaf studies ", "b"),
           "compare EfficientNet, MobileNet, DenseNet, ConvNeXt and vision transformers (ViT) and report 90-99% accuracy, "
           "but on random splits of one dataset, where training and test photos share cameras and conditions. As with "
           "Afifi et al. (3.13), these numbers say little about a phone the model has never seen.")
    bullet(doc, ("Lab-to-field benchmark (Xiang, Shi and Zhu, 2026, Frontiers in Plant Science 17). ", "b"),
           "The study closest to our problem: models trained on one set of conditions, tested on another. A fine-tuned "
           "ResNet-50 fell from 99.7% to 32%. Comparing five frozen models, DINOv2 ViT-S/14 transferred best (43.2%), "
           "CLIP ViT-B/16 was close (41.4%), and a CNN trained with image-text pairs (CLIP ResNet-50) was no better than "
           "an ordinary ImageNet one. Their conclusion: the model matters, but no model closes the gap.")
    bullet(doc, ("DINOv2 for plant species across domains ", "b"),
           "(Neural Computing and Applications, 2025): from herbarium sheets to field photos, DINOv2 improved on the "
           "previous best by 17.7%, which the authors attribute to it attending to overall leaf shape and veins.")
    bullet(doc, ("BioCLIP (Stevens et al., CVPR 2024). ", "b"),
           "A CLIP model trained on 10 million images across the tree of life, which can name a species from text "
           "alone (zero-shot). It never needs our photos, so it cannot learn our phone or day shortcuts, if it knows "
           "the two coffee species.")
    bullet(doc, ("Plant-specific models (PlantNet-300K, PlantCLEF 2024). ", "b"),
           "Not taken further: PlantNet-300K weights already made ResNet-18 worse on unseen phones (B-001), and the "
           "PlantCLEF 2024 models cover south-western European flora, which does not include coffee.")
    para(doc, ("How: ", "b"), "eight models were compared with the same quick screen used throughout (frozen features from "
                              "the same leaf crops with gray-world + CLAHE, a simple classifier on top, leave-one-phone-out): "
                              "ResNet-18 as the reference; EfficientNet-B0, MobileNetV3-Large and ConvNeXt-Tiny (the CNNs "
                              "most compared in coffee-leaf papers); DINOv2 small and base and CLIP (the most robust in the "
                              "benchmark above); and BioCLIP, also tried zero-shot. The rule, written first: a model goes on "
                              "to full training only if it beats ResNet-18 by at least 0.05 on unseen phones. A small margin "
                              "is not enough here, because the best of eight looks better than it is by chance alone. "
                              "Zero-shot BioCLIP had to reach 0.60 on every phone.")
    m001 = load_json(EXP / "model_probe" / "results.json")
    if m001:
        names = {"resnet18": "ResNet-18 (paper's model)", "efficientnet_b0": "EfficientNet-B0",
                 "mobilenet_v3_l": "MobileNetV3-Large", "convnext_tiny": "ConvNeXt-Tiny", "dinov2_s14": "DINOv2 ViT-S/14",
                 "dinov2_b14": "DINOv2 ViT-B/14", "clip_b16": "CLIP ViT-B/16", "bioclip": "BioCLIP ViT-B/16"}
        table(doc, ["Model", "Size (M params)", "Leaf (one phone)", "Session (lower is better)", "Unseen phone (LOPO)",
                    "CPU ms / photo"],
              [[names[r["model"]], f"{r['params_m']:.0f}", f3(r["leaf"]), f3(r["session"]), f3(r["lopo"]),
                f"{r['cpu_ms_per_photo']:.0f}"] for r in m001["results"]], [1.9, 0.8, 0.9, 1.0, 1.0, 0.8])
        zs = m001["zero_shot_bioclip"]
        para(doc, ("Result: none passes. ", "b"),
             "No model beats ResNet-18 on phones it never saw. The best, DINOv2 ViT-B/14, ties it (0.590 vs 0.586) at "
             "about 38 times the computing cost per photo on the server's processor. The larger and newer models do "
             "separate the varieties better within one phone (ConvNeXt-Tiny and DINOv2-B 0.85 against 0.72), but they "
             "also pick up even more of the session (phone and day), so the advantage disappears on a new phone. This "
             "is the same pattern as every other result: the photos, not the model, are the limit. BioCLIP picks up "
             "the least session information but also the least about the leaf, and zero-shot it cannot tell the "
             f"species apart: {zs['per_phone']['XR']:.2f} / {zs['per_phone']['12mini']:.2f} / {zs['per_phone']['15']:.2f} "
             f"on XR / 12 mini / 15, calling {zs['pred_robusta']:.0%} of leaves Robusta.")
    para(doc, ("What this means: ", "b"),
         "on current evidence ResNet-18 remains the right choice, which matches the paper. It is also the cheapest of "
         "the accurate models to run. The one reason to look again is the next photo round: once both varieties are "
         "shot in the same session, a model that sees more leaf detail (ConvNeXt-Tiny, DINOv2-B) could pull ahead. So "
         "the comparison is repeated on the new photos as a step written into the round-2 script beforehand "
         "(train_round2.py models): another model is worth full training only if it beats ResNet-18 by 0.05 on "
         "average AND on every held-out phone, and a switch would be agreed with the adviser before the paper changes.")
    para(doc, ("Limits of this check. ", "b"),
         "It compares frozen features with a simple classifier on top, the same quick screen used throughout, not full "
         "training of each model; three phones; and old photos with the day shortcut built in.")
    ref(doc, "“Run Log” run M-001 and sheet “Model Probe M-001”.")

    r001 = load_json(EXP / "round2" / "dev_results.json")
    doc.add_heading("3.18 Round 2: the same-session photos (R-001)", level=2)
    para(doc, ("The photos. ", "b"),
         "On 9 and 10 October four phones (iPhone 15, Samsung Galaxy A36, Samsung Galaxy Note 9, Xiaomi tablet) "
         "photographed the same leaves of 10 labelled trees, 5 per variety, both varieties on both days, through the "
         "team's collection tool (each photo checked on the phone for blur, exposure and a visible leaf before upload). "
         "839 photos: 105 Arabica and 105 Robusta per phone (the Xiaomi 104 Arabica, one repeated leaf removed). The "
         "leaf detector (3.15) boxed every photo; 736 confident boxes were accepted automatically and the other 103 "
         "were checked and drawn by hand. Photos an extra iPhone took outside the tool were not used in this run. The "
         "vivo phone did not take part: it is kept for the final test on trees never photographed before.")
    para(doc, ("How: ", "b"), "the development check written before the shoot (3.16): every split holds out whole trees "
                              "AND one phone, 3 seeds, the current recipe; step 1 decides whether the September photos "
                              "help, step 2 whether flip + rotation helps.")
    if r001:
        short = {"15": "iPhone 15", "samsung_galaxy_a36_5g": "Galaxy A36", "samsung_sm_n960f": "Note 9",
                 "xiaomi_2410crp4cg": "Xiaomi"}
        table(doc, ["Setup", "Mean", "Worst / best seed"] + [short.get(h, h) for h in r001["phones"]],
              [[k, f3(s["mean"]), f"{min(s['seed_means']):.3f} / {max(s['seed_means']):.3f}"] +
               [f3(s["per_phone"][h]) for h in r001["phones"]] for k, s in r001["summary"].items()],
              [1.9, 0.6, 1.0] + [0.75] * len(r001["phones"]))
        para(doc, ("Result: below chance. ", "b"),
             f"On trees it never saw, the classifier scores {r001['summary']['new only']['mean']:.3f} with the new photos "
             f"and {r001['summary']['new + old']['mean']:.3f} with the September photos added (step 1 keeps them, "
             "+0.043 against the +0.03 rule), on every phone, every seed. Flip + rotation is not adopted. A pipeline test "
             "on the 9 October photos alone had given 0.64, but that day had only 2 trees per variety, and the earlier "
             "scores in this document were never tested on unseen trees at all. The one-time vivo test was not run: "
             "this model is nowhere near its 0.70 bar.")
    ref(doc, "“Run Log” run R-001; sheet “Round 2 R-001 H-001”; experiments/round2/.")

    lc = load_json(EXP / "label_check" / "results.json")
    doc.add_heading("3.19 Why below chance: overfitting to trees, and a pair of trees that looks mislabelled (X-001)", level=2)
    para(doc, ("Why: ", "b"), "a score below a coin flip is not just “nothing learned”; something is pointing the wrong "
                              "way. The checks use the quick screen (frozen features + a simple classifier, the same "
                              "model as the head-only recipe), so each takes seconds.")
    if lc:
        fi, nu, pa = lc["fit"], lc["null"], lc["pairs"]
        bullet(doc, ("Overfitting, not underfitting. ", "b"),
               f"On its own training photos the model scores {fi['train_accuracy']:.2f}; on other leaves of trees it has "
               f"seen {fi['trees_seen']:.2f}; on unseen trees {fi['trees_unseen']:.2f}. The same features tell WHICH of the "
               f"10 trees a photo is from {fi['which_tree']:.2f} of the time (chance 0.10) and which phone "
               f"{fi['which_phone']:.2f} (chance 0.25): tree and phone are far easier to learn than variety from 5 trees "
               f"each. A simpler model does not fix it: as the training score drops from 1.00 to "
               f"{lc['reg'][-1]['training_photos']:.2f}, unseen trees only rise to {lc['reg'][-1]['unseen']:.2f}.")
        bullet(doc, ("Worse than random labels. ", "b"),
               f"Holding out one tree at a time, the real labels score {nu['real']:.2f}, lower than "
               f"{1 - nu['real_beats_share']:.0%} of the {nu['n_fake']} other ways of calling 5 of the 10 trees "
               "“Robusta”. So the labels themselves work against the model.")
        bullet(doc, ("Trees were shot in pairs. ", "b"),
               "Each Arabica tree was photographed right before the Robusta tree of the same number (A1 then R1, ...), "
               "about an hour per pair, so a held-out tree's partner shares its light. Holding out whole pairs still "
               f"gives {pa['all']:.2f} ({pa['no_colour_correction']:.2f} without colour correction), and pair 3 is "
               f"reversed in every test (pair 3: {pa['per_pair']['3']:.2f}).")
        sw = lc["swaps"]
        bullet(doc, ("Pair 3 behaves as if its labels were swapped. ", "b"),
               f"Swapping only A3 and R3 lifts every other pair (their mean {sw['3']['others_mean_as_labelled']:.2f} -> "
               f"{sw['3']['others_mean']:.2f}); no other pair's swap does anything similar (others: "
               + ", ".join(f"pair {k} {v['others_mean'] - v['others_mean_as_labelled']:+.2f}" for k, v in sw.items() if k != "3")
               + "). With pair 3 swapped, R4 is the tree that agrees least with its label "
               f"({lc['per_tree']['pair 3 swapped']['R4']:.2f}).")
        cv = lc["curve"]
        para(doc, ("More trees, but only with correct labels. ", "b"),
             "Training on 2, 4, 6 and 8 trees and testing on an unseen pair and phone:")
        table(doc, ["Labels / model", "2 trees", "4 trees", "6 trees", "8 trees"],
              [[k.replace("swap3_r4", "A3/R3 + R4 swapped").replace("swap3", "A3/R3 swapped").replace("real", "as labelled")
                .replace("resnet18", "ResNet-18").replace("dinov2_b14", "DINOv2-B")] + [f3(v[s]) for s in ("2", "4", "6", "8")]
               for k, v in cv.items()], [2.6, 0.9, 0.9, 0.9, 0.9])
        para(doc, "As labelled, more trees make no difference. With the swap, the score rises with every pair added, "
                  "reaching about 0.64-0.70 at 8 trees.")
    para(doc, ("Field check. ", "b"),
         "The team had independently suspected mislabelled trees. A field rule from inspecting the trees: Arabica has a "
         "longer trunk with spaced-out branches; Robusta is thick, with stems coming out of the trunk close to the "
         "ground. The trees tagged A3, R3 and R4 (then A1 and A5) should be checked against it, with the adviser or the "
         "farmer, before any label changes.")
    para(doc, ("Limits. ", "b"),
         "The swap was found by looking at these photos (five swaps tried, the best kept), so it is a hypothesis to check "
         "at the farm, not a correction. The official labels are unchanged.")
    ref(doc, "“Run Log” run X-001; sheet “Label Check X-001 X-002”; scripts/label_check.py.")

    doc.add_heading("3.20 What if pair 3 (and R4) are mislabelled? (H-001)", level=2)
    para(doc, ("How: ", "b"), "the full R-001 training repeated with only the labels changed, A3 as Robusta and R3 as "
                              "Arabica (and in a second run also R4 as Arabica), step 1 only. Rule, written first: the "
                              "hypothesis is supported if “new only” reaches 0.55 with every phone above 0.50.")
    h1, h2 = load_json(EXP / "round2_swap3" / "dev_results.json"), load_json(EXP / "round2_swap3_r4" / "dev_results.json")
    if h1 and h2 and r001:
        table(doc, ["Labels", "New only", "Worst phone", "New + old", "Supported?"],
              [["As labelled (R-001)", f3(r001["summary"]["new only"]["mean"]), f3(min(r001["summary"]["new only"]["per_phone"].values())),
                f3(r001["summary"]["new + old"]["mean"]), "-"]] +
              [[n, f3(h["summary"]["new only"]["mean"]), f3(min(h["summary"]["new only"]["per_phone"].values())),
                f3(h["summary"]["new + old"]["mean"]), "yes" if h["supported"] else "no"]
               for n, h in (("A3 / R3 swapped", h1), ("A3 / R3 swapped + R4 as Arabica", h2))], [2.4, 0.9, 1.0, 0.9, 0.9])
        para(doc, ("Result: supported. ", "b"),
             f"{h1['summary']['new only']['mean']:.3f} and {h2['summary']['new only']['mean']:.3f} against "
             f"{r001['summary']['new only']['mean']:.3f}, consistent across phones and seeds. With these labels the "
             "September photos no longer help (step 1 keeps “new only”). It is still below the 0.70 bar.")
    ref(doc, "“Run Log” run H-001; sheet “Round 2 R-001 H-001”; experiments/round2_swap3/, round2_swap3_r4/.")

    doc.add_heading("3.21 Are any September photos mislabelled? (X-002)", level=2)
    para(doc, ("How: ", "b"), "the September photos have no tree IDs, so each was matched to its closest round-2 tree "
                              "with a tree matcher (DINOv2 ViT-B/14 features). Corrections to the old labels were then "
                              "judged the fair way: add the corrected old photos to training and score round-2 trees "
                              "that were held out.")
    if lc:
        mt = lc["matcher"]
        bullet(doc, ("The matcher works across phones. ", "b"),
               f"It names the tree on an unseen phone {mt['unseen_phone']:.2f} of the time, and on an unseen phone AND "
               f"unseen leaves {mt['unseen_phone_and_leaves']:.2f} (chance 0.10). Whether it works across days cannot be "
               "tested: each round-2 tree was shot on one day only.")
        sv = lc["sessions"]
        bullet(doc, ("Old sessions match only loosely. ", "b"),
               f"Between {min(s['same_variety'] for s in sv):.0%} and {max(s['same_variety'] for s in sv):.0%} of a "
               "session's photos match a tree of its labelled variety. Some September photos may come from trees "
               "outside these 10, which the matcher can only map to the closest one.")
        sc = {k: v["scores"] for k, v in lc["screen"].items()}
        dif = lambda s, v: s[v] - s["new + old (as labelled)"]
        sess = [v for v in sc["real"] if "session" in v]
        bullet(doc, ("No correction helps. ", "b"),
               "Dropping or relabelling the photos matched to an opposite-variety tree changes the score by "
               f"{min(dif(s, v) for s in sc.values() for v in ('drop mismatches', 'relabel mismatches')):+.3f} to "
               f"{max(dif(s, v) for s in sc.values() for v in ('drop mismatches', 'relabel mismatches')):+.3f}; flipping "
               f"or dropping any one session, {min(dif(s, v) for s in sc.values() for v in sess):+.3f} to "
               f"{max(dif(s, v) for s in sc.values() for v in sess):+.3f}, under all three round-2 label sets. Session "
               "“15 09-19” is slightly positive in all three, too small to call.")
    para(doc, ("A mistake caught. ", "b"),
         "A first version let the matcher know the trees being tested, which passed their labels into training and "
         "made corrections look useful (+0.04 to +0.06). It was replaced, before any conclusion, by a matcher that only "
         "knows each split's training trees.")
    para(doc, ("What this means: ", "b"),
         "no mislabelled September photos can be detected with these tools. Their known weakness stays the design: most "
         "sessions are one phone, one day and one variety.")
    ref(doc, "“Run Log” run X-002; sheet “Label Check X-001 X-002”.")

    doc.add_heading("3.22 Can public leaf photos help? (E-001 to E-004)", level=2)
    para(doc, ("Why: ", "b"),
         "round 2 has only five trees per variety, and the models learn the trees, phones and light instead of the "
         "leaf. Public datasets add leaves from many other trees. They were used before (September) and failed, because "
         "each holds one variety from one place, so “which dataset” gave the answer away. This time the public photos "
         "were only ever added to training: every score is on the round-2 photos, with whole trees and the phone held "
         "out, so a model that only learns “which dataset” cannot gain anything.")
    para(doc, ("Data: ", "b"),
         "healthy leaves from RoCoLe (Robusta, Ecuador, photographed on the plant; 759 after removing 32 exact copies) "
         "and from a Peruvian dataset (Arabica, Saposoa, picked and photographed on white paper; 499). Both are CC BY "
         "4.0 on Mendeley Data. JMuBEN2, the Arabica set used in September, turned out to be about 12 distinct close-ups "
         "of a leaf surface, each repeated 1,400 to 1,800 times, which also explains September’s 100%. Only healthy "
         "leaves were used, so a disease could not stand in for a variety.")
    e1 = load_json(EXP / "public_round2" / "probe.json")
    if e1:
        g = e1["gain_vs_new_only"]
        para(doc, ("E-001, the photos as they are: stopped at the quick check. ", "b"),
             f"Adding them lowered the score ({g['200']:+.3f} with 200 per dataset, {g['all']:+.3f} with all). A model "
             "trained on the public photos alone called every round-2 leaf Robusta: it had learned “leaf on a plant” "
             "(RoCoLe) versus “leaf on paper” (Peru), and every round-2 photo is a leaf on a plant.")
    e2 = {ls: load_json(EXP / f"public_round2_composite{s}" / "results.json")
          for ls, s in (("As labelled", ""), ("A3 / R3 swapped", "_swap3"), ("A3 / R3 swapped + R4", "_swap3_r4"))}
    para(doc, ("E-002, the same leaves on shared backgrounds: ", "b"),
         "every public leaf was cut out (RoCoLe has hand-drawn outlines; the Peruvian leaves separate cleanly from the "
         "paper) and pasted onto a random RoCoLe field photo, so both varieties have the same backgrounds and the same "
         "pasting edges. The quick check passed (the public-only model now called about 70% of round-2 leaves Robusta "
         "instead of 100%), and the full training ran under all three label sets.")
    if all(e2.values()):
        table(doc, ["Labels", "Round-2 photos only", "+ public leaves", "Public leaves only", "Helps?"],
              [[n, f3(d["summary"]["new only (dev)"]["mean"]), f3(d["summary"]["new + public"]["mean"]),
                f3(d["summary"]["public only"]["mean"]), "yes" if d["helps"] else "no"] for n, d in e2.items()],
              [2.0, 1.3, 1.2, 1.3, 0.7])
        d = e2["As labelled"]
        w = d["public_only_within_day_auc"]
        para(doc, ("Result: does not pass the rule in any label set. ", "b"),
             "The rule (written first) asks for +0.05, every seed above the reference’s best and every phone better. "
             f"With the official labels the public leaves add {d['summary']['new + public']['mean'] - d['summary']['new only (dev)']['mean']:+.3f}, "
             "close but one phone is not better; with the H-001 swaps they add nothing.")
        para(doc, ("The surprise: a model that never saw a round-2 photo. ", "b"),
             f"Trained on public leaves only, it scores {d['summary']['public only']['mean']:.3f} on the round-2 trees "
             "under the official labels, better than any model trained on our own photos under those labels. Our own "
             "photos teach the model our ten trees, phones and light; the public leaves, from hundreds of other trees, "
             "teach something that carries over.")
        para(doc, ("What it says about the labels. ", "b"),
             "Because this model never saw our labels, it is an independent check of H-001. Within each shooting day "
             "(the second day’s photos all look more “Robusta” to it, a day effect), it ranked the Robusta trees above "
             f"the Arabica trees in {w['real']:.0%} of pairs with the official labels, {w['swap3']:.0%} with A3 / R3 "
             f"swapped and {w['swap3_r4']:.0%} with R4 also swapped. By the rule written first that is undecided (the "
             "swap would have to fall to 60% or below). It leaned to the official labels, but E-003 below shows that "
             "lean depends on the feature extractor, so it is not evidence either way: the farm check still decides.")
    e3 = load_json(EXP / "public_round2_extra" / "probe.json")
    if e3:
        R3 = e3["results"]
        g3 = lambda k: R3[k]["mean"]
        para(doc, ("E-003, more public leaves and other feature extractors: nothing adopted. ", "b"),
             "Rust is the one disease both datasets have, so adding rust-infected leaves (579 RoCoLe, 499 Peruvian) "
             "gives more leaves without making a disease stand for a variety. It did not help: "
             f"{g3('resnet18 | healthy | public only | real'):.3f} without, {g3('resnet18 | healthy + rust | public only | real'):.3f} "
             "with. DINOv2-B and ConvNeXt-T (the M-001 models that saw leaf detail best) did worse than ResNet-18 "
             f"({g3('dinov2_b14 | healthy | public only | real'):.3f} and {g3('convnext_tiny | healthy | public only | real'):.3f} "
             f"against {g3('resnet18 | healthy | public only | real'):.3f}). They also disagree on the labels: "
             "ResNet-18 and ConvNeXt-T fit the official labels best, DINOv2-B fits the swapped ones best "
             f"({g3('dinov2_b14 | healthy | public only | swap3'):.3f} with A3 / R3 swapped).")
    e4 = load_json(EXP / "public_round2_onlyfull" / "results.json")
    if e4:
        S4 = e4["summary"]
        a4, b4 = S4["last layer (RECIPE) | real"], S4["+ layer4 | real"]
        para(doc, ("E-004, training deeper on the public leaves: ", "b"),
             "with 1,258 public leaves there may be enough data to also train ResNet-18’s last block (layer4), not "
             f"only its last layer. Public-only model, official labels: {a4['mean']:.3f} last layer, {b4['mean']:.3f} with "
             f"layer4 -> {'adopted' if e4['layer4_adopted'] else 'not adopted'} by the rule written first (+0.05, every "
             "seed and phone better).")
    para(doc, ("What this means: ", "b"),
         "public leaves, once their background is neutralised, carry a small real signal about the variety, but not "
         "enough to reach the 0.70 bar, and adding them to our photos does not pass the rule. The limit is still our "
         "own data: ten trees, and an open question about the labels of some of them.")
    ref(doc, "“Run Log” runs E-001 to E-004; sheet “Public Data E-001 to E-004”; scripts/public_data.py, train_round2.py public.")

    doc.add_heading("3.23 Last checks: every labelling, leaf only, and shortcut blockers (H-002, E-005, K-001)", level=2)
    ls = load_json(EXP / "label_search" / "results.json")
    if ls:
        B = ls["backbones"]
        para(doc, ("H-002, every way of labelling the ten trees: none supported. ", "b"),
             "All 456 ways of splitting the trees into two groups were scored the same way (each tree and a phone held "
             "out). The best fit under both ResNet-18 and DINOv2-B was the shooting day (10-09’s trees against "
             f"10-10’s: {B['resnet18']['ranked'][0]['bacc']:.3f} and {B['dinov2_b14']['ranked'][0]['bacc']:.3f}), not a "
             "variety. Changing one or two trees, the two models picked different trees. A labelling and its mirror "
             "also score the same, so a search can never say which group is Arabica. The official labels stay.")
    lo = load_json(EXP / "leaf_only" / "probe.json")
    if lo:
        A5 = lo["averages"]
        para(doc, ("E-005, leaf only for our photos and the public leaves: stopped. ", "b"),
             f"Greying out everything but the leaf scored {A5['mask | new only']:.3f} against {A5['box | new only']:.3f} for "
             f"the box crop (averaged over the label sets), and a model trained on public leaves alone again called "
             f"{lo['masked_public_only_pred_robusta']:.0%} of our leaves Robusta: with no background at all, the light and "
             "colour on the leaf still told the two datasets apart.")
    k1 = load_json(EXP / "shortcut_probe" / "probe.json")
    if k1:
        A, R, V = k1["averages"], k1["results"], k1["voting"]
        para(doc, ("K-001, hiding the phone, day and tree: nothing passes. ", "b"),
             f"Against the reference ({A['ref']:.3f}, averaged over the label sets): a network trained so its features "
             f"cannot reveal the phone and day {A['adv_pd']:.3f}, or the tree {A['adv_t']:.3f}; phone-like blur, noise "
             f"and compression {A['aug']:.3f}; the leaf outline alone {A['shape']:.3f}. The outline alone did better with "
             f"the official labels ({R['shape | real']:.3f} against {R['ref | real']:.3f}) but much worse with R4 as "
             "Arabica: by shape, R4 looks like a Robusta.")
        table(doc, ["Leaves combined per tree", "As labelled", "A3 / R3 swapped", "A3 / R3 swapped + R4"],
              [[k, f3(V[f"{k} | real"]), f3(V[f"{k} | swap3"]), f3(V[f"{k} | swap3_r4"])]
               for k in ("1 leaves", "3 leaves", "5 leaves", "all leaves")], [1.9, 1.3, 1.4, 1.6])
        para(doc, ("Deciding per tree: ", "b"),
             "letting a tree’s leaves vote helps where the model has a real signal, up to "
             f"{V['all leaves | swap3']:.3f} with A3 / R3 swapped, but not with the official labels, where the model gets "
             "whole trees wrong. With ten trees these figures are rough. A per-tree decision in the app would need its "
             "own pass bar, agreed before the vivo test.")
    para(doc, ("What this means: ", "b"),
         "every way of steering the model on these photos has now been tried; none reaches the bar. What remains is "
         "the data: many more trees, both varieties in every session, each tree confirmed on site.")
    ref(doc, "“Run Log” runs H-002, E-005, K-001; scripts/label_search.py, leaf_only_probe.py, shortcut_probe.py.")

    # 4 ------------------------------------------------------------
    doc.add_heading("4. Concepts explained", level=1)
    qa = [
        ("Balanced accuracy",
         "The average of “% of Arabica correct” and “% of Robusta correct”. Unlike plain accuracy, a model "
         "cannot score well by always guessing the more common variety. 0.50 = coin flip."),
        ("Leave-one-phone-out (LOPO)",
         "Train on all phones but one, test on the one left out, and repeat for each phone. It answers the question the "
         "app actually faces: will it work on a farmer's phone it has never seen?"),
        ("Per-image normalisation vs “pixel normalisation”",
         "Training always scales pixels with fixed ImageNet averages; that only puts numbers in a range the network "
         "likes and treats every photo the same. Per-image techniques (white balance, CLAHE, Retinex) adjust each photo "
         "on its own, which is what can remove differences between photos."),
        ("The 32-photo overfit test",
         "Memorising photos is bad for a final model, but as a deliberate check it proves the training code works. If a "
         "model cannot even memorise 32 photos, something is broken (labels mixed up, nothing actually training). That "
         "model is thrown away; real scores always come from a phone the model never saw."),
        ("Transfer learning, and why training takes an hour, not days",
         "ResNet-18 arrives already trained on 1.28 million ImageNet photos, so it can already see edges, textures and "
         "shapes. Only the last part is retrained on the leaves (about 350 photos per run, 12-15 passes, versus roughly "
         "115 million image-views to train ResNet-18 from scratch). Projects that take days typically train detection "
         "models such as YOLO at higher resolution for 100-300 passes, train from scratch, use larger models or datasets, "
         "or have no GPU. Here the limit is clean photos, not computing time."),
        ("Augmentation",
         "Random variations (flips, small shifts, brightness changes) applied on the fly every time a photo is used. It "
         "does not multiply the stored data or the training time, and it cannot create new leaves, trees or sessions, "
         "which is why it cannot replace same-session photos."),
        ("Why the leaf detector (YOLO) comes after, not before",
         "Training already uses perfect hand-drawn crops, so a detector would not improve training. It is needed only so "
         "the app can crop farmers' photos automatically, and only if crops prove worth it. The hand-drawn boxes double "
         "as the detector's training labels. A detector is an addition to the paper and should be disclosed; the paper's "
         "own review cites BrewQen using YOLOv5 on coffee leaves."),
    ]
    for q, a in qa:
        doc.add_heading(q, level=3)
        para(doc, a)

    # 5 ------------------------------------------------------------
    doc.add_heading("5. Integrity rules followed throughout", level=1)
    for text in [
        "Pass/fail rules are written into each script before it runs, so results cannot be argued into a pass afterwards.",
        "The vivo photos (V40 and V2032) are the final test set: not used to train, tune or choose anything; evaluated once at the end.",
        "Filters and flags are decided without seeing the variety, and their balance between varieties and sessions is checked afterwards.",
        "Problem photos are flagged rather than deleted wherever possible, so the effect of excluding them can be measured.",
        "Original photos are never modified. Every processed or derived file can be rebuilt from the originals by a script.",
        "Negative results are recorded as carefully as positive ones.",
        "The classifier stays strictly two-class (Arabica, Robusta), as the paper scopes it; uncertainty is handled by the confirm-or-correct step.",
    ]:
        bullet(doc, text)

    # 6 ------------------------------------------------------------
    doc.add_heading("6. Recommendations for the next photo round", level=1)
    para(doc, "Added after round 2 (3.18-3.21), most important first:")
    for parts in [
        (("Confirm every tree's variety before shooting. ", "b"), "Check each labelled tree against the field rule (Arabica: "
                                                                   "longer trunk, spaced-out branches; Robusta: thick, stems "
                                                                   "close to the ground) with the adviser or the farmer, and "
                                                                   "take one whole-tree photo with its tag in view, so labels "
                                                                   "can be checked later from the photos."),
        (("More trees, fewer leaves per tree. ", "b"), "The model learns from trees, not leaves: 5-10 leaves from each of as "
                                                       "many trees as possible beats 20-35 leaves from a few. With fewer than "
                                                       "10 labelled trees on the farm, trees the adviser identifies (the "
                                                       "unlabelled ones) are the main way to add more."),
        (("Mix the order. ", "b"), "Do not shoot an Arabica tree and then a Robusta tree back to back; spread both varieties "
                                   "over the whole session so time of day and light are not tied to a pair."),
    ]:
        bullet(doc, *parts)
    para(doc, "From before round 2:")
    for parts in [
        (("Same visit, both varieties, alternating. ", "b"), "One Arabica leaf, then one Robusta leaf, on the same phone, at the same time. "
                                                             "This removes the phone, day, weather and framing shortcuts at the source."),
        (("Leave space around the whole leaf. ", "b"), "The tip should be fully inside the photo. Most iPhone 12 mini photos cut it off."),
        (("Same conditions for both varieties. ", "b"), "If leaves are wet, photograph both varieties wet; avoid one variety in sun and the other in shade."),
        (("No hands, feet or clothing near the leaf. ", "b"), "About a fifth of current photos have one inside the leaf's box."),
        (("Record the tree. ", "b"), "Note a tree ID per photo so later tests can hold out whole trees."),
        (("A few phones with many photos beat many phones with a few each. ", "b"), "Roughly 50 per variety per phone per visit is a good target."),
    ]:
        bullet(doc, *parts)

    # 7 ------------------------------------------------------------
    doc.add_heading("7. Training parameters", level=1)
    para(doc, "Every setting used, for checking and reproducing the work. The same tables are in the spreadsheet "
              "(sheet “Parameters”).")
    for title, rows in PARAMETERS:
        doc.add_heading(title, level=2)
        table(doc, ["Setting", "Value"], rows, [2.0, 4.5])

    # 8 ------------------------------------------------------------
    doc.add_heading("8. Files", level=1)
    table(doc, ["File (inside BeanChilling/ai/)", "What it is"], [
        ["experiments/experiment_log.xlsx", "All numbers: Read Me, Findings, one sheet per experiment, Run Log"],
        ["experiments/classifier_investigation.docx", "This document"],
        ["annotations/leaf_boxes.csv", "Hand-drawn leaf boxes and flags, one row per photo"],
        ["annotations/excluded_photos.csv", "Photos excluded, with the reason and rule"],
        ["annotations/photo_quality.csv", "Blur and exposure measurements for every photo"],
        ["scripts/preprocess_probe.py", "Experiment P-001"],
        ["scripts/photo_quality.py", "Screening Q-001"],
        ["scripts/box_leaves.py", "The leaf-boxing tool"],
        ["scripts/segment_leaves.py, review_masks.py, leaf_mask.py, mask_probe.py", "Leaf masks: tracing, review tool, shared masking code, probe C-002"],
        ["scripts/align_leaves.py, label_tips.py, align_probe.py", "Alignment: long axis + rotation, tip labelling tool, probe C-003"],
        ["scripts/glare.py, review_glare.py", "Glare reduction and its blind visual review G-001"],
        ["scripts/crop_probe.py", "Experiment C-001"],
        ["scripts/train_crop_lopo.py", "Experiments T-001 to T-008 and F-001 (python scripts/train_crop_lopo.py <id>)"],
        ["scripts/backbones.py, backbone_probe.py, resolution_probe.py", "Probes B-001, C-004 (PlantNet-300K weights in models/plantnet300k/)"],
        ["scripts/model_probe.py", "Model comparison M-001 (eight image models)"],
        ["scripts/leaf_detector.py", "Leaf detector D-001 (and its final model: python scripts/leaf_detector.py final)"],
        ["scripts/prepare_round2.py, train_round2.py", "Next photo round: intake, development check, one-time vivo test"],
        ["scripts/stage_round2.py, round2_review.py", "Round 2: collection-tool export to intake folder; which detector boxes a person checks"],
        ["scripts/label_check.py", "Checks X-001 and X-002 (overfitting, tree labels, September labels)"],
        ["experiments/round2/, round2_swap3/, round2_swap3_r4/", "Results of R-001 and H-001 (train_round2.py dev [swap3 | swap3_r4])"],
        ["scripts/public_data.py", "Prepares the public leaf photos and the composites on shared backgrounds (E-001 to E-004)"],
        ["experiments/public_round2*/", "Results of E-001 to E-004 (train_round2.py public ...)"],
        ["scripts/build_experiment_log.py, build_experiment_doc.py", "Rebuild the spreadsheet and this document from the results"],
    ], [3.0, 3.5])

    doc.save(OUT)
    print(f"wrote {OUT}")


if __name__ == "__main__":
    build()
