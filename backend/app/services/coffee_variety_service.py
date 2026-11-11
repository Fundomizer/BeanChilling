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


VARIETIES = ("arabica", "robusta")


def interpret(logits: list[float], class_names: list[str], temperature: float = 1.0) -> dict:
    """Turns the model's raw outputs into the answer the app shows.

    Adviser feedback #1 (AI detection) asked for a "not a coffee leaf" class,
    calibrated confidence and the top scores. This makes the server ready for
    a retrained checkpoint without another code change:
    - `temperature` (checkpoint key "temperature", from temperature scaling on
      a validation set) calibrates the confidence; 1.0 leaves it as it is.
    - Any class that isn't a variety (e.g. "not_coffee_leaf") counts as "not a
      coffee leaf": when it wins, `not_coffee_leaf` is true and the variety
      shown is the more likely of the two varieties.
    - `scores` gives every class's probability, highest first, so both
      varieties' scores are always there.
    """
    import math

    t = temperature if temperature and temperature > 0 else 1.0
    scaled = [value / t for value in logits]
    top = max(scaled)
    exps = [math.exp(value - top) for value in scaled]
    total = sum(exps)
    probs = {name: e / total for name, e in zip(class_names, exps)}

    varieties = [name for name in class_names if name in VARIETIES]
    variety = max(varieties, key=lambda name: probs[name])
    winner = max(probs, key=probs.get)
    return {
        "variety": variety,
        "confidence": probs[variety],
        "not_coffee_leaf": winner not in VARIETIES,
        "scores": [
            {"label": name, "score": score}
            for name, score in sorted(probs.items(), key=lambda item: item[1], reverse=True)
        ],
    }


def classify_leaf(image_bytes: bytes) -> dict:
    """Classifies a single leaf photo. Returns variety, confidence, every
    class's score, whether the model thinks it isn't a coffee leaf at all, and
    whether this checkpoint has been validated for real-world use."""
    _load()

    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    tensor = _transform(image).unsqueeze(0)

    with torch.no_grad():
        logits = _model(tensor)[0].tolist()

    return {
        **interpret(logits, _checkpoint["class_names"], _checkpoint.get("temperature", 1.0)),
        "validated": bool(_checkpoint.get("validated", False)),
        "notes": _checkpoint.get("notes", ""),
    }
