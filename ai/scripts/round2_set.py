"""Which round-2 dataset the round-2 scripts work on.

Default: the run without the extra phone (data_round2/, annotations/leaf_boxes_round2*.csv, experiments/round2/).
With --all anywhere on the command line: the same tool photos PLUS the extra phone's (iPhone 12 mini / XR, shot
outside the collection tool) -- data_round2_all/, annotations/leaf_boxes_round2_all*.csv, experiments/round2_all/.
The flag is taken out of sys.argv, so each script's own arguments read as before.

    python scripts/prepare_round2.py <stage folder> data_round2_all
    python scripts/leaf_detector.py prebox --all
    python scripts/round2_review.py --all
    python scripts/box_leaves.py round2 --all
    python scripts/train_round2.py dev --all
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
ALL = "--all" in sys.argv
if ALL:
    sys.argv.remove("--all")
SUFFIX = "_all" if ALL else ""

DATA = HERE / f"data_round2{SUFFIX}"
PRE = HERE / "annotations" / f"leaf_boxes_round2{SUFFIX}_pre.csv"
BOXES = HERE / "annotations" / f"leaf_boxes_round2{SUFFIX}.csv"
REVIEW = HERE / "annotations" / f"review_round2{SUFFIX}.csv"
EXCLUDED = HERE / "annotations" / f"excluded_photos_round2{SUFFIX}.csv"
OUT = HERE / "experiments" / f"round2{SUFFIX}"
