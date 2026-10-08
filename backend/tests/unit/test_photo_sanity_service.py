"""photo_sanity_service.check_foliage_plausibility() -- a pixel-statistics
sanity check (not a real classifier) that a photo plausibly shows foliage.
Needs no trained checkpoint, unlike the leaf classifier, so these run
anywhere.
"""
import io

from PIL import Image

from app.services.photo_sanity_service import check_foliage_plausibility


def _jpeg_bytes(color: tuple[int, int, int], size: tuple[int, int] = (200, 200)) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", size, color).save(buffer, "JPEG")
    return buffer.getvalue()


def test_a_solid_green_photo_reads_as_plausible_foliage():
    result = check_foliage_plausibility(_jpeg_bytes((60, 130, 50)))

    assert result["plausible_leaf"] is True
    assert result["vegetation_fraction"] == 1.0


def test_a_solid_blue_photo_is_flagged():
    # Nothing green about it -- e.g. a photo of the sky, or a blue wall
    result = check_foliage_plausibility(_jpeg_bytes((40, 60, 200)))

    assert result["plausible_leaf"] is False
    assert result["vegetation_fraction"] == 0.0


def test_a_near_blank_photo_is_flagged_without_a_fraction():
    # A lens covered by a finger, or a heavily overexposed/underexposed shot
    # -- too little color detail to say anything about hue at all
    result = check_foliage_plausibility(_jpeg_bytes((250, 250, 250)))

    assert result["plausible_leaf"] is False
    assert result["vegetation_fraction"] is None


def test_a_mostly_green_photo_with_some_soil_and_sky_still_passes():
    # A realistic in-situ tree shot isn't pure green -- mostly foliage, with a
    # patch each of brown soil and blue sky, the way a real branch photo is.
    image = Image.new("RGB", (200, 200), (60, 130, 50))
    for x in range(0, 40):
        for y in range(0, 200):
            image.putpixel((x, y), (120, 90, 60))  # soil
    for x in range(160, 200):
        for y in range(0, 200):
            image.putpixel((x, y), (135, 190, 235))  # sky
    buffer = io.BytesIO()
    image.save(buffer, "JPEG")

    result = check_foliage_plausibility(buffer.getvalue())

    assert result["plausible_leaf"] is True
