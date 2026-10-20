"""Diagnostic, not part of the training pipeline: checks whether arabica vs
robusta in data/ can be separated using features that have nothing to do
with leaf shape -- per-channel color mean/std and image dimensions. If a
trivial classifier on these alone scores anywhere near train.py's 100%
validation accuracy, that's direct evidence the ResNet is picking up on
the RoCoLe-vs-BRACOL photography setup (field photos vs. white-background
studio shots) rather than genuine arabica/robusta leaf differences.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

HERE = Path(__file__).resolve().parent.parent
DATA_DIR = HERE / "data"
SEED = 42


def extract_trivial_features(path: Path) -> list[float]:
    # Color statistics only -- deliberately excludes raw pixel dimensions.
    # JMuBEN2 ships every image pre-resized to a fixed 128x128 while RoCoLe
    # keeps native camera resolutions, which would let width/height alone
    # separate the classes as a dataset-preprocessing artifact unrelated to
    # the background/lighting shortcut this diagnostic is meant to catch.
    with Image.open(path) as img:
        img = img.convert("RGB")
        arr = np.asarray(img.resize((64, 64)), dtype=np.float32) / 255.0
    mean = arr.mean(axis=(0, 1))
    std = arr.std(axis=(0, 1))
    return [*mean, *std]


def main():
    classes = sorted(p.name for p in DATA_DIR.iterdir() if p.is_dir())
    features, labels = [], []
    for label_idx, class_name in enumerate(classes):
        for img_path in (DATA_DIR / class_name).glob("*.jpg"):
            features.append(extract_trivial_features(img_path))
            labels.append(label_idx)

    X = np.array(features)
    y = np.array(labels)
    print(f"classes: {classes}")
    print(f"total images: {len(y)}  (feature vector: mean RGB, std RGB only)")

    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=SEED
    )

    clf = LogisticRegression(max_iter=1000, class_weight="balanced")
    clf.fit(X_train, y_train)
    preds = clf.predict(X_val)

    acc = accuracy_score(y_val, preds)
    print(f"\nAccuracy from trivial (non-leaf-shape) features alone: {acc:.4f}")
    print(classification_report(y_val, preds, target_names=classes))


if __name__ == "__main__":
    main()
