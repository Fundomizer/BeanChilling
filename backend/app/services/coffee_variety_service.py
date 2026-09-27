"""Loads the trained coffee-variety classifier and exposes classify_leaf().

The checkpoint at MODEL_PATH is a bundle produced by ai/train.py: state_dict
plus class_names, preprocessing config (image_size / normalize_mean /
normalize_std), and a validated flag + free-text notes describing how the
model was evaluated. Because that metadata travels with the weights instead
of being hardcoded here, swapping in a retrained model later is "replace
the .pt file" (or point COFFEE_CLASSIFIER_MODEL_PATH at a new one) --
nothing in this module or its caller needs to change.

Current checkpoint status: validated=False. See its "notes" field (surfaced
in every classify_leaf() response) for why -- in short, its published
accuracy (68%) was measured on photos from the single phone it was trained
on; tested against three other phones it had never seen, it scored at
chance (51%) and defaulted to guessing Arabica on them, meaning predictions
should not be treated as reliable variety identification on a phone other
than the one it trained on.
"""
import io
import os
from pathlib import Path

import torch
from PIL import Image
from torch import nn
from torchvision import models, transforms

_DEFAULT_MODEL_PATH = Path(__file__).resolve().parent.parent / "ml_models" / "coffee_classifier.pt"
MODEL_PATH = Path(os.environ.get("COFFEE_CLASSIFIER_MODEL_PATH", _DEFAULT_MODEL_PATH))

_model = None
_checkpoint = None
_transform = None


def _build_model(class_count: int) -> nn.Module:
    model = models.resnet18(weights=None)
    model.fc = nn.Linear(model.fc.in_features, class_count)
    return model


def _load():
    global _model, _checkpoint, _transform
    if _model is not None:
        return

    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"no coffee classifier checkpoint at {MODEL_PATH} -- train one with "
            f"ai/train.py and copy coffee_classifier.pt here, or point the "
            f"COFFEE_CLASSIFIER_MODEL_PATH env var at it"
        )

    checkpoint = torch.load(MODEL_PATH, map_location="cpu", weights_only=False)

    model = _build_model(len(checkpoint["class_names"]))
    model.load_state_dict(checkpoint["state_dict"])
    model.eval()

    size = checkpoint["image_size"]
    transform = transforms.Compose([
        transforms.Resize(int(size * 256 / 224)),
        transforms.CenterCrop(size),
        transforms.ToTensor(),
        transforms.Normalize(checkpoint["normalize_mean"], checkpoint["normalize_std"]),
    ])

    _model, _checkpoint, _transform = model, checkpoint, transform


def classify_leaf(image_bytes: bytes) -> dict:
    """Classifies a single leaf photo. Returns variety, confidence, and
    whether this checkpoint has been validated for real-world use."""
    _load()

    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    tensor = _transform(image).unsqueeze(0)

    with torch.no_grad():
        probs = torch.softmax(_model(tensor), dim=1)[0]
        pred_idx = int(probs.argmax())

    return {
        "variety": _checkpoint["class_names"][pred_idx],
        "confidence": float(probs[pred_idx]),
        "validated": bool(_checkpoint.get("validated", False)),
        "notes": _checkpoint.get("notes", ""),
    }
