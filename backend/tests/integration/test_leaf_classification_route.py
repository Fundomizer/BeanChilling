"""The leaf classifier needs a trained checkpoint on disk (gitignored), so
these tests only cover the parts that don't run the model: who may call it and
what it does with a request that has no photo.
"""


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
