"""classify_leaf with both checkpoint kinds, using small throwaway checkpoints
(untrained ResNet-18 weights) and a fake leaf detector -- the real weights are
gitignored. What is checked is the plumbing: which input the model gets, the
leaf box (including the turned-photo retry), the whole-photo fallback, and the
errors when a file is missing."""
import io

import numpy as np
import pytest
import torch
from PIL import Image

from app.services import coffee_variety_service as svc

ANCHORS = 8400


def _jpeg(size=(300, 400), color=(60, 130, 50), exif_orientation=None) -> bytes:
    buffer = io.BytesIO()
    image = Image.new("RGB", size, color)
    if exif_orientation:
        exif = Image.Exif()
        exif[274] = exif_orientation
        image.save(buffer, "JPEG", exif=exif)
    else:
        image.save(buffer, "JPEG")
    return buffer.getvalue()


def _checkpoint(pipeline=None):
    model = svc._build_model(2)
    c = {"state_dict": model.state_dict(), "class_names": ["arabica", "robusta"], "image_size": 224,
         "normalize_mean": [0.485, 0.456, 0.406], "normalize_std": [0.229, 0.224, 0.225],
         "validated": False, "notes": "test checkpoint"}
    if pipeline:
        c.update(pipeline=pipeline,
                 crop={"source_short_side": 512, "margin": 0.08, "fill": [124 / 255, 116 / 255, 104 / 255],
                       "color": "gray_world+clahe", "clahe_clip": 2.0, "clahe_tiles": 8},
                 detector={"file": "leaf_detector.onnx", "imgsz": 640, "min_conf": 0.25, "rotate_retry_below": 0.5})
    return c


class FakeDetector:
    """Answers with one box per call, given in 640 x 640 letterbox pixels (cx, cy, w, h, conf)."""

    def __init__(self, *answers):
        self.answers, self.shapes = list(answers), []

    def get_inputs(self):
        return [type("Input", (), {"name": "images"})()]

    def run(self, _outputs, feeds):
        x = feeds["images"]
        self.shapes.append(x.shape)
        out = np.zeros((1, 5, ANCHORS), np.float32)
        out[0, :, 7] = self.answers.pop(0)
        return [out]


@pytest.fixture
def fresh(monkeypatch, tmp_path):
    """A clean module state and a model path inside tmp_path."""
    for name in ("_model", "_checkpoint", "_transform", "_detector"):
        monkeypatch.setattr(svc, name, None)
    monkeypatch.setattr(svc, "MODEL_PATH", tmp_path / "coffee_classifier.pt")
    return tmp_path


def _install(tmp_path, monkeypatch, detector, pipeline=svc.LEAF_CROP, with_detector_file=True):
    torch.save(_checkpoint(pipeline), tmp_path / "coffee_classifier.pt")
    if with_detector_file:
        (tmp_path / "leaf_detector.onnx").write_bytes(b"fake")
    import onnxruntime

    monkeypatch.setattr(onnxruntime, "InferenceSession", lambda *a, **k: detector)


def test_the_september_checkpoint_still_classifies_the_whole_photo(fresh):
    torch.save(_checkpoint(), fresh / "coffee_classifier.pt")

    result = svc.classify_leaf(_jpeg())

    assert result["variety"] in ("arabica", "robusta")
    assert 0.5 <= result["confidence"] <= 1
    assert result["notes"] == "test checkpoint"
    assert "leaf_found" not in result


def test_a_leaf_crop_checkpoint_reports_the_leaf_it_found(fresh, monkeypatch):
    # 300 x 400 photo -> letterboxed to 480 x 640 with 80 px grey on each side.
    det = FakeDetector((320, 320, 240, 480, 0.9))
    _install(fresh, monkeypatch, det)

    result = svc.classify_leaf(_jpeg())

    assert result["leaf_found"] is True
    assert result["leaf_confidence"] == pytest.approx(0.9)
    assert det.shapes == [(1, 3, 640, 640)]   # sure enough: no turned retry


def test_the_box_is_mapped_back_from_the_letterbox(fresh, monkeypatch):
    _install(fresh, monkeypatch, FakeDetector((320, 320, 240, 480, 0.9)))
    svc._load()

    box, conf = svc._find_leaf(Image.new("RGB", (300, 400)))

    assert box == pytest.approx((0.25, 0.125, 0.75, 0.875), abs=1e-3)
    assert conf == pytest.approx(0.9)


def test_an_unsure_detector_also_tries_the_photo_turned(fresh, monkeypatch):
    # Upright: 0.3 sure. Turned clockwise (400 x 300 -> letterbox 640 x 480, 80 px top/bottom): 0.8 sure,
    # box u 0.25-0.75, v 0.1-0.5 in the turned photo -> x = v, y = 1 - u in the original.
    det = FakeDetector((320, 320, 100, 100, 0.3), (320, 80 + 0.3 * 480, 320, 0.4 * 480, 0.8))
    _install(fresh, monkeypatch, det)
    svc._load()

    box, conf = svc._find_leaf(Image.new("RGB", (300, 400)))

    assert len(det.shapes) == 2
    assert conf == pytest.approx(0.8)
    assert box == pytest.approx((0.1, 0.25, 0.5, 0.75), abs=1e-3)


def test_no_leaf_falls_back_to_the_whole_photo(fresh, monkeypatch):
    _install(fresh, monkeypatch, FakeDetector((320, 320, 100, 100, 0.1), (320, 320, 100, 100, 0.05)))

    result = svc.classify_leaf(_jpeg())

    assert result["leaf_found"] is False
    assert result["variety"] in ("arabica", "robusta")


def test_the_leaf_crop_keeps_the_grey_padding_and_corrects_only_the_leaf(fresh, monkeypatch):
    _install(fresh, monkeypatch, FakeDetector())
    svc._load()
    image = Image.new("RGB", (512, 1024), (200, 40, 40))   # a tall red "leaf" filling the photo

    t = svc._leaf_crop_tensor(image, (0.0, 0.0, 1.0, 1.0))

    assert t.shape == (3, 224, 224)
    mean = torch.tensor([0.485, 0.456, 0.406]).view(3, 1)
    std = torch.tensor([0.229, 0.224, 0.225]).view(3, 1)
    pixels = t.reshape(3, -1) * std + mean
    padding = pixels.reshape(3, 224, 224)[:, :, 0]          # left edge: padding
    leaf = pixels.reshape(3, 224, 224)[:, :, 112]           # centre column: leaf
    assert torch.allclose(padding, torch.tensor([124, 116, 104]).view(3, 1) / 255, atol=1e-5)
    # gray-world turns a uniformly red photo neutral
    assert float(leaf[0].mean() - leaf[1].mean()) == pytest.approx(0, abs=0.02)


def test_exif_rotation_is_applied_before_looking_for_the_leaf(fresh, monkeypatch):
    det = FakeDetector((320, 320, 240, 480, 0.9))
    _install(fresh, monkeypatch, det)
    seen = []
    real = svc._run_detector
    monkeypatch.setattr(svc, "_run_detector", lambda image, imgsz: seen.append(image.size) or real(image, imgsz))

    svc.classify_leaf(_jpeg(size=(400, 300), exif_orientation=6))   # stored sideways, shown upright

    assert seen == [(300, 400)]


def test_a_missing_detector_file_is_reported(fresh, monkeypatch):
    _install(fresh, monkeypatch, FakeDetector(), with_detector_file=False)

    with pytest.raises(FileNotFoundError, match="leaf_detector.onnx"):
        svc.classify_leaf(_jpeg())


def test_an_unknown_pipeline_is_refused(fresh):
    torch.save(_checkpoint("something_else"), fresh / "coffee_classifier.pt")

    with pytest.raises(ValueError, match="something_else"):
        svc.classify_leaf(_jpeg())
