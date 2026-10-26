"""Builds experiments/experiment_log.xlsx from the experiments' results files.

The workbook is regenerated from scratch every time (results files are the
source of truth), so edit the results or this script, not the .xlsx.

Usage: python scripts/build_experiment_log.py
"""
import json
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

HERE = Path(__file__).resolve().parent.parent
EXP = HERE / "experiments"
OUT = EXP / "experiment_log.xlsx"

FONT = "Arial"
HEAD_FILL = PatternFill("solid", fgColor="1F4E3D")
BASE_FILL = PatternFill("solid", fgColor="EEF3EF")
GOOD_FILL = PatternFill("solid", fgColor="D8EED8")
THIN = Side(style="thin", color="C9D3CC")

VARIANT_INFO = {
    "baseline": "No preprocessing (current pipeline: re-encoded JPEG, centre square, 224 px).",
    "per_image_std": "Each photo's colour channels shifted/stretched to the same average and spread.",
    "gray_world": "White balance: rescale channels so the photo's average colour is neutral grey.",
    "shades_of_gray": "White balance like gray_world but weighted toward bright pixels (p = 6).",
    "clahe": "Local contrast equalisation on lightness only (CLAHE, clip 2.0, 8x8 tiles).",
    "hist_match": "Each channel's histogram matched to the pooled histogram of all included photos.",
    "retinex": "Multi-scale Retinex: divides out smooth lighting, keeps surface detail (sigmas 8/32/96).",
    "grayscale": "Colour removed; brightness only.",
    "chromaticity": "Brightness removed; colour ratios only.",
    "gray_world+clahe": "White balance, then local contrast equalisation.",
    "grayscale+clahe": "Grayscale, then local contrast equalisation.",
    "retinex+grayscale": "Retinex, then grayscale.",
}


def style_header(ws, row, ncols):
    for c in range(1, ncols + 1):
        cell = ws.cell(row, c)
        cell.font = Font(name=FONT, bold=True, color="FFFFFF")
        cell.fill = HEAD_FILL
        cell.alignment = Alignment(wrap_text=True, vertical="center")
        cell.border = Border(bottom=THIN)


def set_widths(ws, widths):
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w


def readme(wb, results):
    ws = wb.active
    ws.title = "Read Me"
    lines = [
        ("BeanChilling leaf classifier: experiment log", "title"),
        ("", None),
        ("Goal", "h"),
        ("Find preprocessing that removes the phone/day 'fingerprint' from the on-site leaf photos "
         "without removing the Arabica-vs-Robusta leaf information, so ResNet-18 can't take that shortcut.", None),
        ("", None),
        ("How each technique is scored (sheet 'Preprocessing Probe')", "h"),
        ("Every technique is applied to every photo with the same fixed settings. Photos are passed through a frozen "
         "ImageNet ResNet-18 (the deployed architecture) and simple classifiers are trained on its features.", None),
        ("Session score: can it guess which phone+date a photo came from (same variety only)? 0 = can't tell, 1 = perfect. LOWER is better.", None),
        ("Day score: can it guess the date among iPhone 12 mini Robusta photos (same phone, same variety)? Pure lighting/day signal. LOWER is better.", None),
        ("Leaf score: Arabica vs Robusta on iPhone XR day 1, the only same-session photos. Balanced accuracy, 0.50 = coin flip. HIGHER is better.", None),
        ("LOPO: train on two phones, test on the third (XR / 12 mini / 15). Balanced accuracy. Reported only: training phones are still day-confounded.", None),
        ("", None),
        ("Pass rule (written before the run)", "h"),
        ("A technique is 'promising' only if: session score drops by at least 0.15 vs baseline AND leaf score drops by no more than 0.05.", None),
        ("", None),
        ("Data", "h"),
        ("ai/data_field_days (624 photos). vivo V40/V2032 excluded from everything: they are the final held-out test set. "
         "iPhone 16 Pro Max (Arabica only) used only in the session score.", None),
        ("", None),
        ("Known limits", "h"),
        ("Phone and day can't be separated in this data, so the session score measures both together.", None),
        ("The leaf set is only 100 photos, and Arabica (12:43-13:09) was shot just before Robusta (13:10-13:25), so slight in-session drift can leak in.", None),
        ("Classifiers on frozen features approximate, but are not the same as, fine-tuning the network.", None),
        ("Preprocessing cannot fix differences that aren't in the pixels' overall look: which trees were shot, framing, leaf condition, shadow direction.", None),
        ("", None),
        ("Files", "h"),
        ("Plain-language write-up of all of this (cites this workbook's sheets and run IDs): classifier_investigation.docx, same folder.", None),
        ("Scripts: ai/scripts/preprocess_probe.py (experiment), ai/scripts/build_experiment_log.py (this workbook).", None),
        ("Visual check of each technique: ai/experiments/preprocess_probe/sheets/<technique>.jpg (3 photos per session).", None),
    ]
    for i, (text, kind) in enumerate(lines, 1):
        c = ws.cell(i, 1, text)
        c.alignment = Alignment(wrap_text=True, vertical="top")
        if kind == "title":
            c.font = Font(name=FONT, bold=True, size=14, color="1F4E3D")
        elif kind == "h":
            c.font = Font(name=FONT, bold=True, size=11, color="1F4E3D")
        else:
            c.font = Font(name=FONT, size=10)
    ws.column_dimensions["A"].width = 120


def probe_sheet(wb, results):
    ws = wb.create_sheet("Preprocessing Probe")
    heads = ["Technique", "What it does", "Session score (lower = better)", "± sd", "Day score (lower = better)", "± sd",
             "Leaf score (higher = better)", "± sd", "LOPO mean", "LOPO: XR held out", "LOPO: 12 mini held out",
             "LOPO: 15 held out", "Session change vs baseline", "Leaf change vs baseline", "Promising?", "Seconds"]
    ws.append(heads)
    style_header(ws, 1, len(heads))
    ws.row_dimensions[1].height = 42
    for r in results:
        pp = r["lopo_per_phone"]
        ws.append([r["variant"], VARIANT_INFO.get(r["variant"], ""), r["session"], r["session_sd"], r["day"], r["day_sd"],
                   r["leaf"], r["leaf_sd"], r["lopo"], pp["XR"], pp["12mini"], pp["15"], None, None, None, r["seconds"]])
    last = len(results) + 1
    for row in range(2, last + 1):
        ws[f"M{row}"] = f"=C{row}-$C$2"
        ws[f"N{row}"] = f"=G{row}-$G$2"
        ws[f"O{row}"] = f'=IF(AND(M{row}<=-0.15,N{row}>=-0.05),"YES","no")'
        for col in range(1, len(heads) + 1):
            cell = ws.cell(row, col)
            cell.font = Font(name=FONT, size=10, bold=(row == 2 and col == 1))
            cell.border = Border(bottom=THIN)
            cell.alignment = Alignment(wrap_text=(col == 2), vertical="top")
            if 3 <= col <= 14:
                cell.number_format = "+0.000;-0.000;0.000" if col in (13, 14) else "0.000"
            if row == 2:
                cell.fill = BASE_FILL
    ws.conditional_formatting.add(f"A2:P{last}", FormulaRule(formula=[f'$O2="YES"'], fill=GOOD_FILL))
    note_row = last + 2
    ws.cell(note_row, 1, "Row 2 (baseline) is the reference. 'Promising?' = session change <= -0.15 AND leaf change >= -0.05 "
                         "(rule written before the run). Scores 0..1; session/day are 'above chance', leaf/LOPO are balanced accuracy.")
    ws.cell(note_row, 1).font = Font(name=FONT, size=9, italic=True)
    set_widths(ws, [20, 52, 14, 8, 14, 8, 14, 8, 11, 12, 13, 12, 14, 13, 11, 9])
    ws.freeze_panes = "C2"


def crop_sheet(wb, data):
    ws = wb.create_sheet("Leaf Crop Probe")
    heads = ["Variant", "Session score (lower = better)", "Day score (lower = better)", "Leaf score (higher = better)",
             "± sd", "LOPO mean", "LOPO: XR held out", "LOPO: 12 mini held out", "LOPO: 15 held out",
             "XR leaf, dry photos only", "XR leaf, wet photos only", "Session change vs full photo",
             "Leaf change vs full photo", "Promising?"]
    ws.append(heads)
    style_header(ws, 1, len(heads))
    ws.row_dimensions[1].height = 42
    results = data["results"]
    for r in results:
        pp, w = r["lopo_per_phone"], r["xr_wet_split"]
        ws.append([r["variant"], r["session"], r["day"], r["leaf"], r["leaf_sd"], r["lopo"], pp["XR"], pp["12mini"], pp["15"],
                   w["dry"]["bacc"], w["wet"]["bacc"], None, None, None])
    last = len(results) + 1
    for row in range(2, last + 1):
        ws[f"L{row}"] = f"=B{row}-$B$2"
        ws[f"M{row}"] = f"=D{row}-$D$2"
        ws[f"N{row}"] = f'=IF(AND(L{row}<=-0.15,M{row}>=-0.05),"YES","no")'
        for col in range(1, len(heads) + 1):
            cell = ws.cell(row, col)
            cell.font = Font(name=FONT, size=10, bold=(row == 2 and col == 1))
            cell.border = Border(bottom=THIN)
            if 2 <= col <= 13:
                cell.number_format = "+0.000;-0.000;0.000" if col in (12, 13) else "0.000"
            if row == 2:
                cell.fill = BASE_FILL
    ws.conditional_formatting.add(f"A2:N{last}", FormulaRule(formula=['$N2="YES"'], fill=GOOD_FILL))
    w = results[0]["xr_wet_split"]
    notes = [
        f"{data['n']} photos (vivo excluded; dropped {data['dropped']}). Crop = hand-drawn box + {int(data['margin'] * 100)}% margin, "
        "padded to a square with grey (never stretched or trimmed). Normalisation is applied to the leaf crop only.",
        f"XR dry/wet columns: leaf score re-run within dry photos ({w['dry']['n_arabica']} Arabica / {w['dry']['n_robusta']} Robusta) "
        f"and within wet photos ({w['wet']['n_arabica']} / {w['wet']['n_robusta']}). Small samples: read loosely.",
        "Boxing flags alone predict the variety (balanced acc.): "
        + ", ".join(f"{k} {v:.2f}" for k, v in data["flags_only"].items()) + ".",
    ]
    for k, text in enumerate(notes):
        c = ws.cell(last + 2 + k, 1, text)
        c.font = Font(name=FONT, size=9, italic=True)
    set_widths(ws, [30, 14, 13, 13, 8, 10, 12, 13, 12, 13, 13, 14, 13, 11])
    ws.freeze_panes = "B2"


def training_sheet(wb, data, title="Training Runs"):
    ws = wb.create_sheet(title)
    heads = ["Setup", "LOPO mean (3 seeds)", "Worst seed", "Best seed", "XR held out", "12 mini held out", "15 held out",
             "Predicts Robusta", "Trainable parameters", "Images / sec", "Beats previous setup?"]
    ws.append(heads)
    style_header(ws, 1, len(heads))
    ws.row_dimensions[1].height = 32
    for name, s in data["summary"].items():
        pp = s["per_phone"]
        ws.append([name, s["mean"], min(s["seed_means"]), max(s["seed_means"]), pp["XR"], pp["12mini"], pp["15"],
                   s["pred_robusta"], s["trainable_params"], round(s["img_per_s"]), {True: "YES", False: "no"}.get(s.get("beats_previous"), "-")])
    top = ws.max_row
    ws.append([])
    ws.append(["Every individual run (setup x seed x held-out phone)"])
    ws.cell(ws.max_row, 1).font = Font(name=FONT, bold=True, color="1F4E3D")
    run_heads = ["Setup", "Seed", "Held-out phone", "Balanced accuracy", "Predicts Robusta", "First-epoch loss", "Last-epoch loss",
                 "Epochs", "Images / sec", "Train seconds"]
    ws.append(run_heads)
    style_header(ws, ws.max_row, len(run_heads))
    for r in data["runs"]:
        ws.append([r["config"], r["seed"], r["held_out"], r["bacc"], r["pred_robusta"], r["losses"][0], r["losses"][-1],
                   r["epochs"], r["img_per_s"], r["train_seconds"]])
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            if cell.font is None or not cell.font.bold:
                cell.font = Font(name=FONT, size=10)
            if isinstance(cell.value, float):
                cell.number_format = "0%" if cell.column in (8,) and cell.row <= top else "0.000"
    for r in range(top + 4, ws.max_row + 1):
        ws.cell(r, 5).number_format = "0%"
    ws.cell(top + 1, 1).value = (f"Overfit check (32 photos): train accuracy {data['overfit']['train_acc']:.0%}. "
                                 "Rule: a setup beats the previous one only if its mean is >= 0.05 higher AND its worst seed "
                                 "beats the previous setup's best seed (written before running).")
    ws.cell(top + 1, 1).font = Font(name=FONT, size=9, italic=True)
    set_widths(ws, [28, 12, 10, 10, 10, 12, 10, 11, 13, 10, 14])
    ws.freeze_panes = "B2"


def parameters_sheet(wb):
    from parameters import PARAMETERS
    ws = wb.create_sheet("Parameters", 2)
    ws.append(["Section", "Setting", "Value"])
    style_header(ws, 1, 3)
    for title, rows in PARAMETERS:
        for k, (setting, value) in enumerate(rows):
            ws.append([title if k == 0 else "", setting, value])
            for col in (1, 2, 3):
                c = ws.cell(ws.max_row, col)
                c.font = Font(name=FONT, size=10, bold=(col == 1))
                c.alignment = Alignment(wrap_text=True, vertical="top")
                c.border = Border(bottom=THIN)
    set_widths(ws, [30, 24, 90])
    ws.freeze_panes = "B2"


def model_probe_sheet(wb, data):
    ws = wb.create_sheet("Model Probe M-001")
    heads = ["Model", "Parameters (millions)", "Feature size", "Leaf score (higher = better)", "Session score (lower = better)",
             "Day score (lower = better)", "LOPO mean", "LOPO: XR held out", "LOPO: 12 mini held out", "LOPO: 15 held out",
             "CPU ms / photo", "Advances?"]
    ws.append(heads)
    style_header(ws, 1, len(heads))
    ws.row_dimensions[1].height = 42
    for r in data["results"]:
        pp = r["lopo_per_phone"]
        ws.append([r["model"], r["params_m"], r["dim"], r["leaf"], r["session"], r["day"], r["lopo"], pp["XR"], pp["12mini"],
                   pp["15"], r["cpu_ms_per_photo"], "reference" if "advances" not in r else ("YES" if r["advances"] else "no")])
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.font = Font(name=FONT, size=10)
            if isinstance(c.value, float) and c.column in range(4, 11):
                c.number_format = "0.000"
    zs = data["zero_shot_bioclip"]
    ws.append([])
    ws.append([f"BioCLIP zero-shot (no training): XR {zs['per_phone']['XR']:.3f}, 12 mini {zs['per_phone']['12mini']:.3f}, "
               f"15 {zs['per_phone']['15']:.3f}; predicts Robusta {zs['pred_robusta']:.0%}. Prompts: "
               + "; ".join(p for v in data["prompts"].values() for p in v)])
    ws.append(["Rule (written before running): a model advances only if LOPO >= ResNet-18 + 0.05; zero-shot needs >= 0.60 "
               "on every phone. Frozen features + logistic regression, same crops and colour correction for every model."])
    for r in (ws.max_row - 1, ws.max_row):
        ws.cell(r, 1).font = Font(name=FONT, size=9, italic=True)
    set_widths(ws, [16, 11, 9, 12, 12, 12, 10, 11, 12, 11, 10, 10])
    ws.freeze_panes = "B2"


def round2_sheet(wb):
    """R-001 and H-001: train_round2.py dev, as labelled and with the H-001 label swaps."""
    sets = [("R-001 as labelled", EXP / "round2"), ("H-001 A3/R3 swapped", EXP / "round2_swap3"),
            ("H-001 A3/R3 swapped + R4 -> Arabica", EXP / "round2_swap3_r4")]
    sets = [(n, json.load(open(d / "dev_results.json"))) for n, d in sets if (d / "dev_results.json").exists()]
    if not sets:
        return
    ws = wb.create_sheet("Round 2 R-001 H-001")
    phones = sets[0][1]["phones"]
    short = {"15": "iPhone 15", "samsung_galaxy_a36_5g": "Galaxy A36", "samsung_sm_n960f": "Galaxy Note 9",
             "xiaomi_2410crp4cg": "Xiaomi tablet"}
    heads = ["Labels", "Setup", "Mean (3 seeds)", "Worst seed", "Best seed"] + [f"{short.get(h, h)} held out" for h in phones] + \
            ["Predicts Robusta", "Runs"]
    ws.append(heads)
    style_header(ws, 1, len(heads))
    ws.row_dimensions[1].height = 32
    for name, d in sets:
        for cfg, sm in d["summary"].items():
            rs = [r for r in d["runs"] if r["config"] == cfg]
            ws.append([name, cfg, sm["mean"], min(sm["seed_means"]), max(sm["seed_means"])] + [sm["per_phone"][h] for h in phones] +
                      [sum(r["pred_robusta"] for r in rs) / len(rs), len(rs)])
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.font = Font(name=FONT, size=10)
            if isinstance(c.value, float):
                c.number_format = "0%" if c.column == len(heads) - 1 else "0.000"
    ws.append([])
    for text in ["Every split holds out whole trees (3 folds balanced by variety) AND one phone (none of its photos, new or old, in "
                 "training); 3 seeds. Recipe: box crop + gray-world + CLAHE, ImageNet ResNet-18, last layer only, 15 epochs.",
                 "Pre-declared: step 1 keeps the old September photos only if >= +0.03; step 2 adopts flip + rotation only if "
                 "higher with its worst seed above the recipe's best. H-001 (step 1 only): supported if 'new only' >= 0.55 "
                 "with every phone > 0.50.",
                 "H-001 labels are a hypothesis found from these photos (X-001), not corrections; official labels unchanged."]:
        ws.append([text])
        ws.cell(ws.max_row, 1).font = Font(name=FONT, size=9, italic=True)
    set_widths(ws, [30, 24, 11, 10, 10] + [12] * len(phones) + [11, 7])
    ws.freeze_panes = "C2"


def label_check_sheet(wb):
    """X-001 and X-002 (label_check.py)."""
    path = EXP / "label_check" / "results.json"
    if not path.exists():
        return
    d = json.load(open(path, encoding="utf-8"))
    ws = wb.create_sheet("Label Check X-001 X-002")

    def block(title, heads, rows, note=None):
        if ws.max_row > 1:
            ws.append([])
        ws.append([title])
        ws.cell(ws.max_row, 1).font = Font(name=FONT, bold=True, color="1F4E3D")
        ws.append(heads)
        style_header(ws, ws.max_row, len(heads))
        for r in rows:
            ws.append(r)
            for c in ws[ws.max_row]:
                c.font = Font(name=FONT, size=10)
                if isinstance(c.value, float):
                    c.number_format = "0.000"
        if note:
            ws.append([note])
            ws.cell(ws.max_row, 1).font = Font(name=FONT, size=9, italic=True)

    f = d["fit"]
    block("X-001 Fit: overfitting or underfitting?", ["Check", "Score", "Chance"],
          [["Variety, scored on its own training photos", f["train_accuracy"], 0.5],
           ["Variety, trees seen in training (other leaves)", f["trees_seen"], 0.5],
           ["Variety, whole trees held out", f["trees_unseen"], 0.5],
           ["Which of the 10 trees", f["which_tree"], 0.1], ["Which of the 4 phones", f["which_phone"], 0.25]])
    n = d["null"]
    block("X-001 Real labels vs fake labels (leave one tree out)", ["Labels", "Balanced accuracy"],
          [["Real varieties", n["real"]], [f"Fake 5-vs-5 splits (n={n['n_fake']}): mean", n["fake_mean"]],
           ["Fake: 5th percentile", n["fake_p5"]], ["Fake: 95th percentile", n["fake_p95"]]],
          f"The real labels score lower than {1 - n['real_beats_share']:.0%} of the fake splits.")
    block("X-001 Shooting times (PH time)", ["Tree", "Day", "From", "To", "Photos"],
          [[r["tree"], r["day"], r["from"], r["to"], r["photos"]] for r in d["times"]],
          "Each Arabica tree was shot right before a Robusta tree of the same number.")
    pairs = sorted(d["pairs"]["per_pair"])
    block("X-001 Leave one tree PAIR out (A_k + R_k held out together)",
          ["Labels"] + [f"Pair {k}" for k in pairs] + ["Other pairs' mean"],
          [["As labelled"] + [d["pairs"]["per_pair"][k] for k in pairs] + [""],
           ["As labelled, no colour correction"] + [d["pairs"]["per_pair_no_colour_correction"][k] for k in pairs] + [""]] +
          [[f"Pair {s} swapped"] + [v["per_pair"][k] for k in pairs] + [v["others_mean"]] for s, v in sorted(d["swaps"].items())],
          "A pair's own score just flips when its labels are swapped; what matters is whether the OTHER pairs improve.")
    pt = d["per_tree"]
    trees = list(pt["as labelled"])
    block("X-001 Share of each tree's photos called its labelled variety (model saw neither it nor its partner)",
          ["Labels"] + trees, [[k] + [v[t] for t in trees] for k, v in pt.items()])
    block("X-001 Simpler model (regularisation), dev design", ["C (smaller = simpler)", "Training photos", "Unseen trees + phone"],
          [[r["C"], r["training_photos"], r["unseen"]] for r in d["reg"]])
    sizes = sorted({int(k) for v in d["curve"].values() for k in v})
    block("X-001 More trees: train on n trees, test on an unseen pair + unseen phone", ["Labels / features"] + [f"{s} trees" for s in sizes],
          [[k] + [v[str(s)] for s in sizes] for k, v in d["curve"].items()])
    m = d["matcher"]
    block("X-002 Tree matcher (DINOv2 ViT-B/14), validated on round 2", ["Check", "Score"],
          [["Tree on an unseen phone (chance 0.10)", m["unseen_phone"]],
           ["Tree on an unseen phone + unseen leaves", m["unseen_phone_and_leaves"]]] +
          [[f"Errors going to: {k}", v] for k, v in m["errors"].items()])
    block("X-002 September sessions mapped to round-2 trees",
          ["Session", "Label", "Photos", "Share mapped to labelled variety", "Matched trees"],
          [[r["session"], r["label"], r["photos"], r["same_variety"], ", ".join(f"{k}:{v}" for k, v in r["matched"].items())]
           for r in d["sessions"]])
    sets = list(d["screen"])
    variants = list(d["screen"][sets[0]]["scores"])
    block("X-002 Corrections to the September labels, judged on round-2 held-out trees", ["Variant"] + [f"Round-2 labels: {s}" for s in sets],
          [[v] + [d["screen"][s]["scores"][v] for s in sets] for v in variants],
          "Mismatches = old photos the matcher (knowing only the split's training trees) puts on an opposite-variety tree "
          "with confidence >= 0.5. swap3 / swap3_r4 = the H-001 label sets.")
    set_widths(ws, [44, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14])


def run_log(wb, runs):
    ws = wb.create_sheet("Run Log")
    heads = ["Run ID", "Date", "Experiment", "What changed", "Data", "Split / evaluation", "Model", "Hardware",
             "Total time (s)", "Headline result", "Notes"]
    ws.append(heads)
    style_header(ws, 1, len(heads))
    for run in runs:
        ws.append([run.get(h, "") for h in heads])
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.font = Font(name=FONT, size=10)
            cell.alignment = Alignment(wrap_text=True, vertical="top")
            cell.border = Border(bottom=THIN)
    set_widths(ws, [9, 11, 20, 34, 30, 34, 26, 18, 10, 44, 44])
    ws.freeze_panes = "B2"


def findings_sheet(wb, findings):
    ws = wb.create_sheet("Findings", 1)
    heads = ["Date", "Run", "Finding", "Evidence"]
    ws.append(heads)
    style_header(ws, 1, len(heads))
    for f in findings:
        ws.append([f.get(h, "") for h in heads])
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.font = Font(name=FONT, size=10)
            cell.alignment = Alignment(wrap_text=True, vertical="top")
            cell.border = Border(bottom=THIN)
    set_widths(ws, [11, 8, 90, 40])
    ws.freeze_panes = "A2"


def public_sheet(wb):
    """E-001 to E-004: public leaves as extra training data (train_round2.py public)."""
    p1, p2 = EXP / "public_round2" / "probe.json", EXP / "public_round2_composite" / "probe.json"
    if not p1.exists():
        return
    ws = wb.create_sheet("Public Data E-001 to E-004")
    short = {"15": "iPhone 15", "samsung_galaxy_a36_5g": "Galaxy A36", "samsung_sm_n960f": "Galaxy Note 9",
             "xiaomi_2410crp4cg": "Xiaomi tablet"}

    def block(title, heads, rows, note=None):
        if ws.max_row > 1:
            ws.append([])
        ws.append([title])
        ws.cell(ws.max_row, 1).font = Font(name=FONT, bold=True, color="1F4E3D")
        ws.append(heads)
        style_header(ws, ws.max_row, len(heads))
        for r in rows:
            ws.append(r)
            for c in ws[ws.max_row]:
                c.font = Font(name=FONT, size=10)
                if isinstance(c.value, float):
                    c.number_format = "0%" if heads[c.column - 1] == "Predicts Robusta" else "0.000"
        if note:
            ws.append([note])
            ws.cell(ws.max_row, 1).font = Font(name=FONT, size=9, italic=True)

    for run, path in (("E-001", p1), ("E-002", p2)):
        if not path.exists():
            continue
        d = json.load(open(path))
        phones = list(next(iter(d["label_sets"]["real"].values()))["per_phone"])
        block(f"{run} probe (frozen ResNet-18 features + logistic regression)",
              ["Labels", "Arm", "Mean"] + [f"{short.get(h, h)} held out" for h in phones] + ["Predicts Robusta"],
              [[ls, arm, r["mean"]] + [r["per_phone"][h] for h in phones] + [r["pred_robusta"]]
               for ls, arms in d["label_sets"].items() for arm, r in arms.items()],
              f"Gate (pre-declared): full training unless 'new + public' is > 0.02 worse than 'new only' averaged over "
              f"label sets. Result: {'go' if d['full_training'] else 'stop'} "
              f"({', '.join(f'{k} {v:+.3f}' for k, v in d['gain_vs_new_only'].items())}).")
    full = [(ls, EXP / f"public_round2_composite{s}" / "results.json") for ls, s in
            (("real", ""), ("swap3", "_swap3"), ("swap3_r4", "_swap3_r4"))]
    full = [(ls, json.load(open(p))) for ls, p in full if p.exists()]
    if full:
        phones = list(full[0][1]["summary"]["new + public"]["per_phone"])
        block("E-002 full training (ResNet-18, last layer, 3 seeds)",
              ["Labels", "Setup", "Mean", "Worst seed", "Best seed"] + [f"{short.get(h, h)} held out" for h in phones] +
              ["Predicts Robusta", "Helps?"],
              [[ls, cfg, s["mean"], min(s["seed_means"]), max(s["seed_means"])] + [s["per_phone"][h] for h in phones] +
               [s["pred_robusta"], ("yes" if d["helps"] else "no") if cfg == "new + public" else ""]
               for ls, d in full for cfg, s in d["summary"].items()],
              "'new only (dev)' = R-001 / H-001's runs, reused after an exact spot-check reproduction. Helps (pre-declared): "
              ">= +0.05, worst seed above the reference's best, better on every phone.")
        d = full[0][1]
        block("E-002 'public only' (trained on no round-2 photo): tree-level checks, mean of 3 seeds",
              ["Labels", "Tree AUC", "Within-day tree AUC"],
              [[k, d["public_only_tree_auc"][k], d["public_only_within_day_auc"][k]] for k in d["public_only_tree_auc"]],
              f"Pre-declared: real labels supported over H-001 if within-day >= 0.85 (real) and <= 0.60 (swap3). "
              f"Result: {d['labels_supported']}.")
    p3 = EXP / "public_round2_extra" / "probe.json"
    if p3.exists():
        d = json.load(open(p3))
        phones = list(next(iter(d["results"].values()))["per_phone"])
        block("E-003 probe: more public leaves (rust) and other backbones",
              ["Backbone", "Data", "Arm", "Labels", "Mean"] + [f"{short.get(h, h)} held out" for h in phones] +
              ["Predicts Robusta", "Within-day tree AUC"],
              [k.split(" | ") + [r["mean"]] + [r["per_phone"][h] for h in phones] + [r["pred_robusta"], r.get("within_day_auc", "")]
               for k, r in d["results"].items()],
              f"Pre-declared: rust adopted if 'public only' (real labels) >= +0.03 and no swap drops > 0.02 -> "
              f"{d['rust_adopted']}; a backbone beats ResNet-18 at >= +0.05 and every phone better -> {d['backbone_beats_resnet18']}.")
    p4 = EXP / "public_round2_onlyfull" / "results.json"
    if p4.exists():
        d = json.load(open(p4))
        phones = list(next(iter(d["summary"].values()))["per_phone"])
        block("E-004 'public only' full training: last layer vs + layer4 (3 seeds)",
              ["Setup", "Labels", "Mean", "Worst seed", "Best seed"] + [f"{short.get(h, h)} held out" for h in phones] +
              ["Predicts Robusta", "Within-day tree AUC"],
              [k.split(" | ") + [s["mean"], min(s["seed_means"]), max(s["seed_means"])] + [s["per_phone"][h] for h in phones] +
               [s["pred_robusta"], s["within_day_auc"]] for k, s in d["summary"].items()],
              f"Pre-declared (real labels): layer4 adopted at >= +0.05, worst seed above the last-layer recipe's best, every "
              f"phone better -> {'adopted' if d['layer4_adopted'] else 'not adopted'}.")
    ws.append([])
    for text in ["Public data (CC BY 4.0, Mendeley Data): RoCoLe, Parraga-Alava et al. 2019, doi:10.17632/c5yvn32dzg.2 (Robusta, "
                 "Ecuador, on the plant); Coffee leaf dataset by phytosanitary class, Santa Maria Pinedo 2026, "
                 "doi:10.17632/mfpxg4y65r.2 (Arabica, Peru, on white paper). Only ever used for training; every score is on "
                 "round-2 photos with whole trees and the phone held out.",
                 "E-002 / E-003 composites: each public leaf cut out and pasted onto a random RoCoLe photo, so both varieties "
                 "share backgrounds (public_data.py)."]:
        ws.append([text])
        ws.cell(ws.max_row, 1).font = Font(name=FONT, size=9, italic=True)
    set_widths(ws, [14, 16, 14, 10, 10, 11, 11, 11, 11, 11, 11])


def load(name):
    return json.load(open(EXP / name, encoding="utf-8")) if (EXP / name).exists() else []


def main():
    results = json.load(open(EXP / "preprocess_probe" / "results.json"))
    wb = Workbook()
    readme(wb, results)
    findings_sheet(wb, load("findings.json"))
    probe_sheet(wb, results)
    if (EXP / "crop_probe" / "results.json").exists():
        crop_sheet(wb, json.load(open(EXP / "crop_probe" / "results.json")))
    train = EXP / "train_crop" / "results.json"
    if train.exists() and "summary" in json.load(open(train)):
        training_sheet(wb, json.load(open(train)))
    t002 = EXP / "train_retinex" / "results.json"
    if t002.exists() and "summary" in json.load(open(t002)):
        training_sheet(wb, json.load(open(t002)), "Training Runs T-002")
    f001 = EXP / "train_flags" / "results.json"
    if f001.exists() and "summary" in json.load(open(f001)):
        training_sheet(wb, json.load(open(f001)), "Training Runs F-001")
    t003 = EXP / "train_mask" / "results.json"
    if t003.exists() and "summary" in json.load(open(t003)):
        training_sheet(wb, json.load(open(t003)), "Training Runs T-003")
    t004 = EXP / "train_align" / "results.json"
    if t004.exists() and "summary" in json.load(open(t004)):
        training_sheet(wb, json.load(open(t004)), "Training Runs T-004")
    for run_id, folder in (("T-005", "train_tta"), ("T-006", "train_resolution"), ("T-007", "train_geoaug"),
                           ("T-008", "train_yolo")):
        p = EXP / folder / "results.json"
        if p.exists() and "summary" in json.load(open(p)):
            training_sheet(wb, json.load(open(p)), f"Training Runs {run_id}")
    if (EXP / "model_probe" / "results.json").exists():
        model_probe_sheet(wb, json.load(open(EXP / "model_probe" / "results.json")))
    round2_sheet(wb)
    label_check_sheet(wb)
    public_sheet(wb)
    parameters_sheet(wb)
    run_log(wb, load("runs.json"))
    wb.save(OUT)
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
