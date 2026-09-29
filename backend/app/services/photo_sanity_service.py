"""A lightweight, non-blocking check that an uploaded leaf photo plausibly
shows foliage at all -- the adviser's concern (2026-09-29) that nothing today
verifies a farmer actually photographed a leaf rather than something else
entirely (a document, a person, the wrong part of the tree, a finger over the
lens).

This is a pixel-statistics heuristic, not a species/subject classifier -- a
real vision model (e.g. CLIP zero-shot against a handful of text prompts, or
an on-device labeler) would catch far more, but needs a new, fairly heavy
dependency and a model download; this needs neither, runs in milliseconds on
the same request the leaf classifier already handles, and catches the most
common accidental failures. Deliberately conservative (a generous vegetation
threshold, a separate near-blank check) so it almost never second-guesses a
real leaf photo -- a false "this doesn't look right" is worse for a farmer in
the field than an occasional miss.
"""
import io

from PIL import Image

# PIL's HSV hue runs 0-255 for a full 360 degree wheel. This band covers
# yellow-green through green to teal-green -- healthy leaf greens, autumnal
# yellow-browns, and the olive tones a leaf photographed in shade often reads
# as. Pixels outside 20-245 value or under 40 saturation are near-gray
# (shadow, glare, a white background) and are excluded rather than counted,
# since hue is meaningless for them.
_VEG_HUE_LOW, _VEG_HUE_HIGH = 25, 130
_MIN_VALUE, _MIN_SATURATION, _MAX_VALUE = 20, 40, 245
_SAMPLE_SIZE = (64, 64)

# Below this fraction of colorful pixels reading as vegetation, the photo is
# flagged. Picked generously on purpose -- see the module docstring.
_MIN_VEGETATION_FRACTION = 0.12
# Below this many colorful pixels at all (out of 64*64=4096), the frame is
# closer to a blank/near-solid image (lens covered, heavy blur, a wall) than
# a real photo -- flagged regardless of hue.
_MIN_COLORFUL_PIXELS = 200


def check_foliage_plausibility(image_bytes: bytes) -> dict:
    """Returns {"plausible_leaf": bool, "vegetation_fraction": float | None}.

    False is a hint the app surfaces as a soft warning -- the farmer can
    still confirm and save regardless, same as the variety suggestion itself
    (Objective 3: the farmer always has the final say).
    """
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB").resize(_SAMPLE_SIZE)
    pixels = image.convert("HSV").get_flattened_data()

    colorful = [h for h, s, v in pixels if _MIN_VALUE < v < _MAX_VALUE and s > _MIN_SATURATION]
    if len(colorful) < _MIN_COLORFUL_PIXELS:
        return {"plausible_leaf": False, "vegetation_fraction": None}

    vegetation = sum(1 for h in colorful if _VEG_HUE_LOW <= h <= _VEG_HUE_HIGH)
    fraction = vegetation / len(colorful)
    return {"plausible_leaf": fraction >= _MIN_VEGETATION_FRACTION, "vegetation_fraction": round(fraction, 3)}
