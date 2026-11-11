"""Loads the trained coffee-variety classifier and exposes classify_leaf().

The checkpoint at MODEL_PATH is a bundle: state_dict plus class_names,
preprocessing config (image_size / normalize_mean / normalize_std), and a
validated flag + free-text notes describing how the model was evaluated.
Because that metadata travels with the weights instead of being hardcoded
here, swapping in a retrained model is "replace the .pt file" (or point
COFFEE_CLASSIFIER_MODEL_PATH at a new one).

Two checkpoint kinds are understood:

* no "pipeline" key (the September model, ai/train_field.py): the whole photo,
  resized and centre-cropped.
* "pipeline": "leaf_crop_v1" (the round-2 model, ai/scripts/train_final.py): a
  leaf detector (YOLO, exported to ONNX; file named in the checkpoint's
  "detector" section, next to the checkpoint) finds the leaf; the photo is
  scaled to a 512 px short side, the leaf box plus an 8% margin is cut out,
  fitted into a grey 224 px square, and gray-world + CLAHE colour correction
  is applied to the leaf part only -- the same steps the model was trained on
  (ai/scripts/train_crop_lopo.py). If no leaf is found the whole photo is used
  and "leaf_found" is False in the response.

Neither model is validated: on trees and phones they had not seen in testing,
both scored about chance (see each checkpoint's "notes", returned in every
response). The farmer always confirms or corrects the suggested variety.
"""
import io
import os
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageOps
from torch import nn
from torchvision import models, transforms

_DEFAULT_MODEL_PATH = Path(__file__).resolve().parent.parent / "ml_models" / "coffee_classifier.pt"
MODEL_PATH = Path(os.environ.get("COFFEE_CLASSIFIER_MODEL_PATH", _DEFAULT_MODEL_PATH))
LEAF_CROP = "leaf_crop_v1"

_model = None
_checkpoint = None
_transform = None
_detector = None


def _build_model(class_count: int) -> nn.Module:
    model = models.resnet18(weights=None)
    model.fc = nn.Linear(model.fc.in_features, class_count)
    return model


def _load():
    global _model, _checkpoint, _transform, _detector
    if _model is not None:
        return

    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"no coffee classifier checkpoint at {MODEL_PATH} -- copy coffee_classifier.pt "
            f"here, or point the COFFEE_CLASSIFIER_MODEL_PATH env var at it"
        )

    checkpoint = torch.load(MODEL_PATH, map_location="cpu", weights_only=False)

    detector = None
    if checkpoint.get("pipeline") == LEAF_CROP:
        detector_path = MODEL_PATH.parent / checkpoint["detector"]["file"]
        if not detector_path.exists():
            raise FileNotFoundError(
                f"this classifier needs its leaf detector at {detector_path} -- copy "
                f"{checkpoint['detector']['file']} next to the checkpoint"
            )
        # Imported here so a server running the September model needs neither package.
        import onnxruntime

        options = onnxruntime.SessionOptions()
        # By default onnxruntime's threads keep spinning after each run, starving PyTorch's
        # threads: the ResNet step then took ~1 s instead of ~50 ms.
        options.add_session_config_entry("session.intra_op.allow_spinning", "0")
        options.add_session_config_entry("session.inter_op.allow_spinning", "0")
        detector = onnxruntime.InferenceSession(str(detector_path), options, providers=["CPUExecutionProvider"])
    elif checkpoint.get("pipeline") is not None:
        raise ValueError(f"unknown classifier pipeline {checkpoint['pipeline']!r} in {MODEL_PATH}")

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

    _model, _checkpoint, _transform, _detector = model, checkpoint, transform, detector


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


# ---------------------------------------------------------------- leaf detector

def _run_detector(image: Image.Image, imgsz: int):
    """Highest-confidence leaf box as fractions (x0, y0, x1, y1) and its confidence.
    Letterboxed to imgsz x imgsz with grey 114, as the detector was trained (Ultralytics)."""
    import cv2

    rgb = np.asarray(image)
    h, w = rgb.shape[:2]
    r = min(imgsz / h, imgsz / w)
    nw, nh = int(round(w * r)), int(round(h * r))
    if (nw, nh) != (w, h):
        rgb = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_LINEAR)
    dw, dh = (imgsz - nw) / 2, (imgsz - nh) / 2
    top, left = int(round(dh - 0.1)), int(round(dw - 0.1))
    canvas = np.full((imgsz, imgsz, 3), 114, np.uint8)
    canvas[top:top + nh, left:left + nw] = rgb
    x = (canvas.astype(np.float32) / 255).transpose(2, 0, 1)[None]
    out = _detector.run(None, {_detector.get_inputs()[0].name: x})[0][0]   # (5, anchors): cx, cy, w, h, conf
    k = int(out[4].argmax())
    cx, cy, bw, bh, conf = (float(v) for v in out[:, k])
    box = (
        min(1.0, max(0.0, (cx - bw / 2 - left) / nw)),
        min(1.0, max(0.0, (cy - bh / 2 - top) / nh)),
        min(1.0, max(0.0, (cx + bw / 2 - left) / nw)),
        min(1.0, max(0.0, (cy + bh / 2 - top) / nh)),
    )
    return box, conf


def _find_leaf(image: Image.Image):
    """The detector learned from upright leaves; if it is unsure, also try the photo
    turned 90 degrees clockwise (same rule as the BeanChilling Collection checker)."""
    cfg = _checkpoint["detector"]
    box, conf = _run_detector(image, cfg["imgsz"])
    if conf < cfg["rotate_retry_below"]:
        (u0, v0, u1, v1), conf_r = _run_detector(image.transpose(Image.Transpose.ROTATE_270), cfg["imgsz"])
        if conf_r > conf:
            box, conf = (v0, 1 - u1, v1, 1 - u0), conf_r   # rotated (u, v) -> original x = v, y = 1 - u
    if conf < cfg["min_conf"] or box[2] <= box[0] or box[3] <= box[1]:
        return None, conf
    return box, conf


# ---------------------------------------------------------------- leaf crop input

def _gray_world(x):
    m = x.mean((0, 1))
    return np.clip(x * (m.mean() / (m + 1e-6)), 0, 1)


def _clahe(x, clip, tiles):
    import cv2

    lab = cv2.cvtColor((x * 255).astype(np.uint8), cv2.COLOR_RGB2LAB)
    lab[..., 0] = cv2.createCLAHE(clipLimit=clip, tileGridSize=(tiles, tiles)).apply(lab[..., 0])
    return cv2.cvtColor(lab, cv2.COLOR_LAB2RGB).astype(np.float32) / 255


def _leaf_crop_tensor(image: Image.Image, box):
    """Same steps as train_crop_lopo.py's evaluation input (load_cache -> crop_leaf ->
    letterbox -> leaf_only(gray_world + CLAHE) -> ImageNet normalisation)."""
    cfg, size = _checkpoint["crop"], _checkpoint["image_size"]
    s = cfg["source_short_side"] / min(image.size)
    im = image.resize((round(image.width * s), round(image.height * s)), Image.LANCZOS)

    W, H = im.size
    x0, y0, x1, y1 = box[0] * W, box[1] * H, box[2] * W, box[3] * H
    m = cfg["margin"] * max(x1 - x0, y1 - y0)
    x0, x1 = max(0, x0 - m), min(W, x1 + m)
    y0, y1 = max(0, y0 - m), min(H, y1 + m)
    c = im.crop((round(x0), round(y0), round(x1), round(y1)))
    k = size / max(c.size)
    c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.BILINEAR)

    a = np.empty((size, size, 3), np.float32)
    a[:] = np.asarray(cfg["fill"], np.float32)
    ox, oy = (size - c.width) // 2, (size - c.height) // 2
    leaf = np.asarray(c, np.float32) / 255
    a[oy:oy + c.height, ox:ox + c.width] = _clahe(_gray_world(leaf), cfg["clahe_clip"], cfg["clahe_tiles"])

    t = torch.from_numpy(np.ascontiguousarray(a)).permute(2, 0, 1)
    return transforms.functional.normalize(t, _checkpoint["normalize_mean"], _checkpoint["normalize_std"])


# ---------------------------------------------------------------- API

def classify_leaf(image_bytes: bytes) -> dict:
    """Classifies a single leaf photo. Returns variety, confidence, every
    class's score, whether the model thinks it isn't a coffee leaf at all, and
    whether this checkpoint has been validated for real-world use."""
    _load()

    image = Image.open(io.BytesIO(image_bytes))
    extra = {}
    if _checkpoint.get("pipeline") == LEAF_CROP:
        # Phones store "rotate this photo" in EXIF; the model was trained on upright photos.
        image = ImageOps.exif_transpose(image).convert("RGB")
        box, conf = _find_leaf(image)
        extra = {"leaf_found": box is not None, "leaf_confidence": round(conf, 3)}
        tensor = _leaf_crop_tensor(image, box or (0.0, 0.0, 1.0, 1.0)).unsqueeze(0)
    else:
        tensor = _transform(image.convert("RGB")).unsqueeze(0)

    with torch.no_grad():
        logits = _model(tensor)[0].tolist()

    return {
        **interpret(logits, _checkpoint["class_names"], _checkpoint.get("temperature", 1.0)),
        "validated": bool(_checkpoint.get("validated", False)),
        "notes": _checkpoint.get("notes", ""),
        **extra,
    }
