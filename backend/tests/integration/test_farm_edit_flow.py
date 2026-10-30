"""Integration tests for the rest of the farm profile: the form fields that are
persisted (address, farming practices, map pin) and editing or
deleting a farm the signed-in owner actually owns.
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


def _create_farm(client, token, **body):
    response = client.post("/api/farms", json={"name": "Test Farm", **body}, headers=_headers(token))
    assert response.status_code == 201
    return response.get_json()


def test_farm_form_fields_are_persisted_and_listed(client):
    token = _token(client)

    created = _create_farm(
        client,
        token,
        address="Baguio City",
        farming_practices="Shade grown",
        coordinates=[120.596, 16.4023],
    )

    assert created["address"] == "Baguio City"
    assert created["farming_practices"] == "Shade grown"
    assert created["coordinates"] == [120.596, 16.4023]

    listed = client.get("/api/farms", headers=_headers(token)).get_json()[0]
    assert listed["coordinates"] == [120.596, 16.4023]
    assert listed["address"] == "Baguio City"


def test_farm_without_a_pin_omits_coordinates(client):
    token = _token(client)

    assert "coordinates" not in _create_farm(client, token)


def test_farm_owner_can_edit_their_farm(client):
    token = _token(client)
    farm = _create_farm(client, token, address="Old address")

    response = client.patch(
        f"/api/farms/{farm['farm_id']}",
        json={"name": "Renamed Farm", "address": "New address", "coordinates": [121.0, 16.5]},
        headers=_headers(token),
    )

    assert response.status_code == 200
    body = response.get_json()
    assert body["name"] == "Renamed Farm"
    assert body["address"] == "New address"
    assert body["coordinates"] == [121.0, 16.5]


def test_editing_a_farm_leaves_unsent_fields_alone(client):
    token = _token(client)
    farm = _create_farm(client, token, address="Keep me", farming_practices="Organic")

    response = client.patch(
        f"/api/farms/{farm['farm_id']}", json={"name": "Just the name"}, headers=_headers(token)
    )

    body = response.get_json()
    assert body["name"] == "Just the name"
    assert body["address"] == "Keep me"
    assert body["farming_practices"] == "Organic"


def test_cannot_edit_or_delete_someone_elses_farm(client):
    owner_token = _token(client)
    farm = _create_farm(client, owner_token)
    other_token = _token(client, user={**_FARM_OWNER, "email": "someone.else@samcis.test"})

    edit = client.patch(
        f"/api/farms/{farm['farm_id']}", json={"name": "Hijacked"}, headers=_headers(other_token)
    )
    remove = client.delete(f"/api/farms/{farm['farm_id']}", headers=_headers(other_token))

    assert edit.status_code == 404
    assert remove.status_code == 404
    still_there = client.get(f"/api/farms/{farm['farm_id']}", headers=_headers(owner_token))
    assert still_there.get_json()["name"] == "Test Farm"


def test_coffee_roaster_cannot_edit_or_delete_a_farm(client):
    owner_token = _token(client)
    farm = _create_farm(client, owner_token)
    roaster_token = _token(client, user=_ROASTER)

    edit = client.patch(
        f"/api/farms/{farm['farm_id']}", json={"name": "x"}, headers=_headers(roaster_token)
    )
    remove = client.delete(f"/api/farms/{farm['farm_id']}", headers=_headers(roaster_token))

    assert edit.status_code == 403
    assert remove.status_code == 403


def test_deleting_a_farm_removes_it_along_with_its_trees_and_harvests(client):
    token = _token(client)
    farm_id = _create_farm(client, token)["farm_id"]
    client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={"name": "Arabica 1", "type": "arabica", "date_planted": "2025-01-01", "lat": 16.4, "lng": 120.6},
        headers=_headers(token),
    )
    client.post(
        "/api/harvests",
        json={
            "farm_id": farm_id,
            "harvest_date": "2026-09-01",
            "quantity": 10,
            "unit": "kg",
            "quality_grade": "Grade A",
            "harvest_method": "Hand-picked",
        },
        headers=_headers(token),
    )

    response = client.delete(f"/api/farms/{farm_id}", headers=_headers(token))

    assert response.status_code == 204
    assert client.get("/api/farms", headers=_headers(token)).get_json() == []
    assert client.get("/api/harvests", headers=_headers(token)).get_json() == []
