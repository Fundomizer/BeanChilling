"""Integration tests for the Help & Support submission (thesis Figure 26/41):
a signed-in user reports an issue with a title and description. Write side
only for now -- nothing reads these back yet, same as ActivityLog before the
Activity Logs screens existed.
"""
from tests.legacy_roaster import legacy_roaster_token
_FARM_OWNER = {
    "first_name": "Robe",
    "last_name": "Abadecio",
    "email": "robe@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}

_ROASTER = {
    "first_name": "Aisley",
    "last_name": "Ragel",
    "email": "aisley@samcis.test",
    "password": "hunter2222",
    "type": "coffee_roaster",
}


def _token(client, user=_FARM_OWNER):
    # Roasters can no longer register; an existing roaster account is made directly
    if user.get("type") == "coffee_roaster":
        return legacy_roaster_token(user)
    return client.post("/api/auth/register", json=user).get_json()["access_token"]


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def test_a_support_ticket_can_be_submitted_and_is_logged(client):
    token = _token(client)

    response = client.post(
        "/api/support-tickets",
        json={"title": "Camera won't open", "description": "The leaf photo camera crashes on save."},
        headers=_headers(token),
    )

    assert response.status_code == 201
    body = response.get_json()
    assert body["title"] == "Camera won't open"
    assert body["description"] == "The leaf photo camera crashes on save."
    assert body["date_created"]

    logs = client.get("/api/activity-logs", headers=_headers(token)).get_json()
    assert (logs[0]["title"], logs[0]["category"]) == ("Support request submitted - Camera won't open", "support")


def test_a_coffee_roaster_can_also_submit_a_ticket(client):
    # Figure 41 mirrors Figure 26 on the roaster side -- not owner-only.
    token = _token(client, user=_ROASTER)

    response = client.post(
        "/api/support-tickets",
        json={"title": "Map won't load", "description": "Tiles never render on the shared farm's map."},
        headers=_headers(token),
    )

    assert response.status_code == 201


def test_support_ticket_validation_rejects_missing_fields(client):
    token = _token(client)

    response = client.post("/api/support-tickets", json={"title": "Only a title"}, headers=_headers(token))

    assert response.status_code == 400
    assert response.get_json()["error"] == "validation_error"


def test_support_ticket_requires_a_token(client):
    response = client.post("/api/support-tickets", json={"title": "x", "description": "x"})

    assert response.status_code == 401
