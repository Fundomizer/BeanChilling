"""Integration tests for farm creation/listing (thesis §3.3: "As a Farm
Owner, I should be able to register a farm and set up my farm profile"),
the prerequisite for coffee-tree documentation -- a tree always belongs to
a farm.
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


def _register_and_get_token(client, user=_FARM_OWNER):
    # Roasters can no longer register; an existing roaster account is made directly
    if user.get("type") == "coffee_roaster":
        return legacy_roaster_token(user)
    response = client.post("/api/auth/register", json=user)
    return response.get_json()["access_token"]


def _auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


def test_farm_owner_can_create_and_list_a_farm(client):
    token = _register_and_get_token(client)

    create_response = client.post(
        "/api/farms", json={"name": "SAMCIS Plantation"}, headers=_auth_headers(token)
    )
    assert create_response.status_code == 201
    body = create_response.get_json()
    assert body["name"] == "SAMCIS Plantation"
    assert body["tree_count"] == 0
    assert body["owner_name"] == "Robe Abadecio"

    list_response = client.get("/api/farms", headers=_auth_headers(token))
    assert list_response.status_code == 200
    farms = list_response.get_json()
    assert len(farms) == 1
    assert farms[0]["farm_id"] == body["farm_id"]


def test_create_farm_rejects_a_blank_name(client):
    token = _register_and_get_token(client)

    response = client.post("/api/farms", json={"name": ""}, headers=_auth_headers(token))

    assert response.status_code == 400
    assert response.get_json()["error"] == "validation_error"


def test_coffee_roaster_cannot_create_a_farm(client):
    token = _register_and_get_token(client, user=_ROASTER)

    response = client.post(
        "/api/farms", json={"name": "Not allowed"}, headers=_auth_headers(token)
    )

    assert response.status_code == 403


def test_listing_farms_only_returns_the_current_users_own_farms(client):
    owner_token = _register_and_get_token(client)
    client.post("/api/farms", json={"name": "Owner's farm"}, headers=_auth_headers(owner_token))

    other_owner = {**_FARM_OWNER, "email": "someone.else@samcis.test"}
    other_token = _register_and_get_token(client, user=other_owner)

    response = client.get("/api/farms", headers=_auth_headers(other_token))

    assert response.status_code == 200
    assert response.get_json() == []
