"""Runs the trained coffee_classifier_field.pt checkpoint over a folder of
unlabeled leaf photos and writes each prediction + confidence to a CSV.

This is NOT an accuracy check -- there are no ground-truth labels for these
photos, so there's nothing to score against. It's a face-validity pass: do
the predictions look plausible (reasonable split between classes, sensible
confidence levels) rather than degenerate (e.g. everything called one class,
or every confidence sitting at ~50/50 with no real signal)?

Usage: python scripts/predict_unlabeled.py <source_folder> <output_csv>
"""
import csv
import sys
from pathlib import Path

import torch
from PIL import Image
from torch import nn
from torchvision import models, transforms
import pillow_heif

pillow_heif.register_heif_opener()

MODEL_PATH = Path(__file__).resolve().parent.parent / "coffee_classifier_field.pt"
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".heic", ".webp", ".bmp"}


def load_model():
    checkpoint = torch.load(MODEL_PATH, map_location="cpu", weights_only=False)
    class_names = checkpoint["class_names"]

    model = models.resnet18(weights=None)
    model.fc = nn.Linear(model.fc.in_features, len(class_names))
    model.load_state_dict(checkpoint["state_dict"])
    model.eval()

    transform = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(checkpoint["image_size"]),
        transforms.ToTensor(),
        transforms.Normalize(checkpoint["normalize_mean"], checkpoint["normalize_std"]),
    ])
    return model, class_names, transform


@torch.no_grad()
def predict(model, class_names, transform, path: Path):
    img = Image.open(path).convert("RGB")
    tensor = transform(img).unsqueeze(0)
    probs = torch.softmax(model(tensor), dim=1)[0]
    pred_idx = probs.argmax().item()
    return class_names[pred_idx], probs[pred_idx].item(), probs.tolist()


def main():
    if len(sys.argv) != 3:
        print("usage: python scripts/predict_unlabeled.py <source_folder> <output_csv>")
        sys.exit(1)

    source_dir = Path(sys.argv[1])
    out_csv = Path(sys.argv[2])

    model, class_names, transform = load_model()
    paths = sorted(p for p in source_dir.iterdir() if p.suffix.lower() in IMAGE_EXTS)

    rows = []
    for i, path in enumerate(paths, 1):
        try:
            pred_class, confidence, probs = predict(model, class_names, transform, path)
        except Exception as e:
            print(f"  FAILED: {path.name}: {e}")
            continue
        rows.append([path.name, pred_class, f"{confidence:.4f}"] +
                    [f"{p:.4f}" for p in probs])
        if i % 50 == 0:
            print(f"  processed {i}/{len(paths)}")

    header = ["filename", "predicted_class", "confidence"] + class_names
    with open(out_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(header)
        writer.writerows(rows)

    counts = {c: sum(1 for r in rows if r[1] == c) for c in class_names}
    confidences = [float(r[2]) for r in rows]
    print(f"\ntotal predicted: {len(rows)}")
    print(f"class counts: {counts}")
    print(f"confidence: mean={sum(confidences)/len(confidences):.4f}, "
          f"min={min(confidences):.4f}, max={max(confidences):.4f}")
    print(f"low-confidence (<0.6): {sum(1 for c in confidences if c < 0.6)}")
    print(f"high-confidence (>0.85): {sum(1 for c in confidences if c > 0.85)}")
    print(f"wrote {out_csv}")


if __name__ == "__main__":
    main()
