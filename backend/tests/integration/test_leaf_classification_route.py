"""The leaf classifier needs a trained checkpoint on disk (gitignored), so
these tests only cover the parts that don't run the model: who may call it and
what it does with a request that has no photo.
"""
import io

from PIL import Image

from app.routes import coffee_variety_route


def _token(client):
    body = {
        "first_name": "Robe",
        "last_name": "Abadecio",
        "email": "robe@samcis.test",
        "password": "hunter2222",
        "type": "farm_owner",
    }
    return client.post("/api/auth/register", json=body).get_json()["access_token"]


def test_classifying_a_leaf_requires_a_signed_in_user(client):
    response = client.post("/api/leaf-classifications")

    assert response.status_code == 401


def test_classifying_without_a_photo_is_rejected(client):
    response = client.post(
        "/api/leaf-classifications", headers={"Authorization": f"Bearer {_token(client)}"}
    )

    assert response.status_code == 400


def _green_jpeg() -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (200, 200), (60, 130, 50)).save(buffer, "JPEG")
    return buffer.getvalue()


def test_a_classified_leaf_also_carries_the_foliage_sanity_check(client, monkeypatch):
    # classify_leaf itself is stubbed out -- it needs a trained checkpoint
    # this test environment doesn't have -- so this only proves the route
    # merges photo_sanity_service's fields into the same response, on the
    # same bytes, without a second upload.
    monkeypatch.setattr(
        coffee_variety_route,
        "classify_leaf",
        lambda image_bytes: {"variety": "arabica", "confidence": 0.9, "validated": False, "notes": ""},
    )

    response = client.post(
        "/api/leaf-classifications",
        data={"leaf_image": (io.BytesIO(_green_jpeg()), "leaf.jpg")},
        content_type="multipart/form-data",
        headers={"Authorization": f"Bearer {_token(client)}"},
    )

    assert response.status_code == 200
    body = response.get_json()
    assert body["variety"] == "arabica"
    assert body["plausible_leaf"] is True
    assert body["vegetation_fraction"] == 1.0
