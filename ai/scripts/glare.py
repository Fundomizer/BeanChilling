"""Step 4: glare reduction -- soften shine and water-droplet highlights.

Highlights are near-white, colourless pixels: brightness V = max(R,G,B) above
V_THRESH and saturation (max-min)/max below S_THRESH. Their brightness is
compressed toward V_THRESH (V' = V_THRESH + (V - V_THRESH) * KEEP), with the
weight blurred so no hard edge or halo forms. Nothing is painted in or copied
from elsewhere (unlike inpainting), so no texture is invented: highlighted
pixels keep their own detail, only dimmer.

Applied to the crop before the usual gray-world + CLAHE, so it is the only thing
that changes compared with the current best input. Settings decided before any
result was seen. A person checks before/after pairs (scripts/review_glare.py)
before it is used: 3 or more of 30 marked "texture altered" rejects the step.
"""
import cv2
import numpy as np

V_THRESH = 0.80
S_THRESH = 0.25
KEEP = 0.35          # share of the brightness above the threshold that survives
EDGE_SIGMA = 1.5     # px, softens the highlight weight's edge


def highlight_weight(x: np.ndarray) -> np.ndarray:
    """0..1 per pixel: how much of a highlight it is (x: HxWx3 float 0..1)."""
    v = x.max(-1)
    s = (v - x.min(-1)) / np.maximum(v, 1e-6)
    w = np.clip((v - V_THRESH) / (1 - V_THRESH), 0, 1) * np.clip((S_THRESH - s) / S_THRESH, 0, 1)
    w = np.where((v > V_THRESH) & (s < S_THRESH), np.maximum(w, 0.0), 0.0).astype(np.float32)
    return np.clip(cv2.GaussianBlur(w, (0, 0), EDGE_SIGMA) * 1.5, 0, 1)


def soften_glare(x: np.ndarray) -> np.ndarray:
    """Compress highlight brightness; every channel scaled by the same factor, so hue is kept."""
    v = x.max(-1, keepdims=True)
    target = np.where(v > V_THRESH, V_THRESH + (v - V_THRESH) * KEEP, v)
    scale = target / np.maximum(v, 1e-6)
    w = highlight_weight(x)[..., None]
    return np.clip(x * (1 - w + w * scale), 0, 1).astype(np.float32)
