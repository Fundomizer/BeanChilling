"""Builds data/robusta/, data/arabica/, and holdout_bracol/ from the raw
datasets.

Robusta source: RoCoLe (Parraga-Alava et al., 2019, Mendeley DOI
10.17632/c5yvn32dzg.2), collected as real-world smartphone field photos in
Ecuador. raw_robusta/ holds the 1560 images plus RoCoLE-csv.csv, a raw
Labelbox export: each row's "External ID" column gives the image filename
and its "Label" column is a JSON blob whose top-level "classification"
field is "healthy" or a rust/mite severity label. Only images whose
classification is "healthy" are copied into data/robusta/ (791 images).

Arabica source: JMuBEN2 (Mendeley DOI 10.17632/tgv3zb82nd.1), also
real-world field photos (Mutira coffee plantation, Kirinyaga, Kenya, taken
with a digital camera). raw_arabica_jmuben2/ holds an 800-image random
sample (of 18,984 total, all pre-labeled "Healthy" by the dataset itself --
see scripts/sample_jmuben2.py) copied as-is into data/arabica/.

JMuBEN2 replaced an earlier attempt using BRACOL (Brazilian Arabica Coffee
Leaf dataset): BRACOL's leaves are shot on a white studio background, a
world apart from RoCoLe's natural field photos. A ResNet trained on
BRACOL-vs-RoCoLe hit 100% validation accuracy, but so did a trivial
classifier using nothing but background color and image size -- proof the
model was learning "which dataset" rather than "which species" (see
scripts/diagnose_domain_gap.py). JMuBEN2 and RoCoLe are both field photos,
which should close most of that gap.

BRACOL's healthy images (144, after a corrupted-download recovery -- see
scripts/recover_bracol_zip.py) are kept as holdout_bracol/: a same-species,
different-domain sample never used for training, so train.py can report
whether the JMuBEN2-trained model still recognizes arabica leaves shot
under completely different conditions than it trained on. This is the
generalization check a held-out portion of JMuBEN2 itself could not give,
since that would just confirm the model fits JMuBEN2's own photography
setup, not real cross-domain robustness.
"""
import csv
import json
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent

RAW_ROBUSTA = HERE / "raw_robusta"
RAW_ARABICA_JMUBEN2 = HERE / "raw_arabica_jmuben2"
RAW_ARABICA_BRACOL = HERE / "raw_arabica"
DATA_DIR = HERE / "data"
HOLDOUT_DIR = HERE / "holdout_bracol"


def prepare_robusta():
    annotation_path = RAW_ROBUSTA / "RoCoLE-csv.csv"
    csv.field_size_limit(10_000_000)  # Label column embeds a full polygon mask

    out_dir = DATA_DIR / "robusta"
    out_dir.mkdir(parents=True, exist_ok=True)

    copied = 0
    with open(annotation_path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            label = json.loads(row["Label"])
            if label.get("classification") != "healthy":
                continue
            filename = row["External ID"]
            src = RAW_ROBUSTA / filename
            if not src.exists():
                continue
            shutil.copy2(src, out_dir / filename)
            copied += 1

    print(f"robusta: copied {copied} healthy images to {out_dir}")


def prepare_arabica():
    out_dir = DATA_DIR / "arabica"
    out_dir.mkdir(parents=True, exist_ok=True)

    copied = 0
    for src in RAW_ARABICA_JMUBEN2.glob("*.jpg"):
        shutil.copy2(src, out_dir / src.name)
        copied += 1

    print(f"arabica: copied {copied} healthy images (JMuBEN2 sample) to {out_dir}")


def prepare_bracol_holdout():
    leaf_dir = RAW_ARABICA_BRACOL / "coffee-datasets" / "coffee-datasets" / "leaf"
    annotation_path = leaf_dir / "dataset.csv"
    images_dir = leaf_dir / "images"

    HOLDOUT_DIR.mkdir(parents=True, exist_ok=True)

    copied = 0
    with open(annotation_path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row["severity"] != "0":
                continue
            filename = f"{row['id']}.jpg"
            src = images_dir / filename
            if not src.exists():
                continue
            shutil.copy2(src, HOLDOUT_DIR / filename)
            copied += 1

    print(f"holdout: copied {copied} healthy BRACOL images (never trained on) to {HOLDOUT_DIR}")


def main():
    prepare_robusta()
    prepare_arabica()
    prepare_bracol_holdout()


if __name__ == "__main__":
    main()
