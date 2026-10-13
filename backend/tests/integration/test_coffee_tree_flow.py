"""Integration tests for coffee-tree creation/listing under a farm (thesis
§3.3's "Build tree profile" use case, minus the leaf-photo/classification
sub-step and QR/photo storage, which aren't wired into this endpoint yet).
"""
from datetime import date

_FARM_OWNER = {
    "first_name": "Robe",
    "last_name": "Abadecio",
    "email": "robe@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}

_TREE_PAYLOAD = {
    "name": "Arabica 1",
    "type": "arabica",
    "date_planted": "2022-08-04",
    "lat": 16.4023,
    "lng": 120.5960,
}


def _auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


def _register_and_get_token(client, user=_FARM_OWNER):
    response = client.post("/api/auth/register", json=user)
    return response.get_json()["access_token"]


def _create_farm(client, token, name="SAMCIS Plantation"):
    response = client.post("/api/farms", json={"name": name}, headers=_auth_headers(token))
    return response.get_json()["farm_id"]


def test_farm_owner_can_create_and_list_a_tree(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    create_response = client.post(
        f"/api/farms/{farm_id}/coffee-trees", json=_TREE_PAYLOAD, headers=_auth_headers(token)
    )
    assert create_response.status_code == 201
    body = create_response.get_json()
    assert body["name"] == "Arabica 1"
    assert body["coffeeType"] == "arabica"
    assert body["coordinates"] == [120.596, 16.4023]
    assert body["farmId"] == farm_id
    assert body["farm"] == "SAMCIS Plantation"
    assert body["qrCode"] == f"TREE-{body['id']}"

    list_response = client.get(f"/api/farms/{farm_id}/coffee-trees", headers=_auth_headers(token))
    assert list_response.status_code == 200
    trees = list_response.get_json()
    assert len(trees) == 1
    assert trees[0]["id"] == body["id"]


def test_create_tree_persists_the_reverse_geocoded_address(client):
    # The address is looked up client-side (services/gis/geocoding.ts, same as
    # Farm's) and sent along with lat/lng -- the server just stores it.
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={**_TREE_PAYLOAD, "address": "La Trinidad, Benguet"},
        headers=_auth_headers(token),
    )

    assert response.status_code == 201
    assert response.get_json()["address"] == "La Trinidad, Benguet"


def test_create_tree_without_an_address_leaves_it_null(client):
    # Offline, or wherever the geocoder has nothing to say about a coordinate,
    # no address is sent at all -- the tree still saves, just without one.
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees", json=_TREE_PAYLOAD, headers=_auth_headers(token)
    )

    assert response.status_code == 201
    assert response.get_json()["address"] is None


def test_edit_tree_can_update_its_address(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)
    tree = _create_tree(client, token, farm_id, address="Old Address")

    response = client.patch(
        f"/api/farms/{farm_id}/coffee-trees/{tree['id']}",
        json={"lat": 16.5, "lng": 121.0, "address": "New Address"},
        headers=_auth_headers(token),
    )

    assert response.status_code == 200
    assert response.get_json()["address"] == "New Address"


def test_date_documented_is_the_creation_date_not_the_planting_date(client):
    # Thesis section 2.3: documentation date is "recorded automatically at
    # the time the tree profile is created" -- a distinct data point from the
    # planting date Figure 14 has the farmer type in by hand.
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees", json=_TREE_PAYLOAD, headers=_auth_headers(token)
    )

    body = response.get_json()
    assert body["datePlanted"] == "2022-08-04"
    assert body["dateDocumented"] == date.today().isoformat()


def test_create_tree_rejects_an_invalid_variety(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={**_TREE_PAYLOAD, "type": "liberica"},
        headers=_auth_headers(token),
    )

    assert response.status_code == 400
    assert response.get_json()["error"] == "validation_error"


def test_cannot_create_a_tree_under_someone_elses_farm(client):
    owner_token = _register_and_get_token(client)
    farm_id = _create_farm(client, owner_token)

    other_owner = {**_FARM_OWNER, "email": "someone.else@samcis.test"}
    other_token = _register_and_get_token(client, user=other_owner)

    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees", json=_TREE_PAYLOAD, headers=_auth_headers(other_token)
    )

    assert response.status_code == 404


def test_get_single_farm_returns_404_for_a_nonexistent_farm(client):
    token = _register_and_get_token(client)

    response = client.get("/api/farms/999", headers=_auth_headers(token))

    assert response.status_code == 404


def test_get_single_farm_returns_the_farm_for_its_owner(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    response = client.get(f"/api/farms/{farm_id}", headers=_auth_headers(token))

    assert response.status_code == 200
    assert response.get_json()["farm_id"] == farm_id


# --- edit/delete (thesis Figure 15, "Edit Coffee Plants": a documented plant
# can be edited, have its photos retaken, or deleted) -----------------------


def _create_tree(client, token, farm_id, **overrides):
    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={**_TREE_PAYLOAD, **overrides},
        headers=_auth_headers(token),
    )
    assert response.status_code == 201
    return response.get_json()


def test_farm_owner_can_edit_a_tree(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)
    tree = _create_tree(client, token, farm_id)

    response = client.patch(
        f"/api/farms/{farm_id}/coffee-trees/{tree['id']}",
        json={"name": "Renamed", "type": "robusta", "lat": 16.5, "lng": 121.0},
        headers=_auth_headers(token),
    )

    assert response.status_code == 200
    body = response.get_json()
    assert body["name"] == "Renamed"
    assert body["coffeeType"] == "robusta"
    assert body["coordinates"] == [121.0, 16.5]

    listed = client.get(f"/api/farms/{farm_id}/coffee-trees", headers=_auth_headers(token)).get_json()
    assert listed[0]["name"] == "Renamed"


def test_edit_tree_rejects_an_invalid_variety(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)
    tree = _create_tree(client, token, farm_id)

    response = client.patch(
        f"/api/farms/{farm_id}/coffee-trees/{tree['id']}",
        json={"type": "liberica"},
        headers=_auth_headers(token),
    )

    assert response.status_code == 400
    assert response.get_json()["error"] == "validation_error"


def test_cannot_edit_a_tree_under_someone_elses_farm(client):
    owner_token = _register_and_get_token(client)
    farm_id = _create_farm(client, owner_token)
    tree = _create_tree(client, owner_token, farm_id)

    other_owner = {**_FARM_OWNER, "email": "someone.else@samcis.test"}
    other_token = _register_and_get_token(client, user=other_owner)

    response = client.patch(
        f"/api/farms/{farm_id}/coffee-trees/{tree['id']}",
        json={"name": "Hijacked"},
        headers=_auth_headers(other_token),
    )

    assert response.status_code == 404


def test_edit_tree_returns_404_for_a_nonexistent_tree(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    response = client.patch(
        f"/api/farms/{farm_id}/coffee-trees/999",
        json={"name": "Ghost"},
        headers=_auth_headers(token),
    )

    assert response.status_code == 404


def test_farm_owner_can_delete_a_tree(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)
    tree = _create_tree(client, token, farm_id)

    response = client.delete(
        f"/api/farms/{farm_id}/coffee-trees/{tree['id']}", headers=_auth_headers(token)
    )

    assert response.status_code == 204
    listed = client.get(f"/api/farms/{farm_id}/coffee-trees", headers=_auth_headers(token)).get_json()
    assert listed == []


def test_cannot_delete_a_tree_under_someone_elses_farm(client):
    owner_token = _register_and_get_token(client)
    farm_id = _create_farm(client, owner_token)
    tree = _create_tree(client, owner_token, farm_id)

    other_owner = {**_FARM_OWNER, "email": "someone.else@samcis.test"}
    other_token = _register_and_get_token(client, user=other_owner)

    response = client.delete(
        f"/api/farms/{farm_id}/coffee-trees/{tree['id']}", headers=_auth_headers(other_token)
    )

    assert response.status_code == 404


def test_leaf_attributes_are_saved_in_a_fixed_order_and_can_be_edited(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    create_response = client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={**_TREE_PAYLOAD, "leaf_attributes": ["wavy_edges", "glossy_surface", "wavy_edges"]},
        headers=_auth_headers(token),
    )
    assert create_response.status_code == 201
    tree = create_response.get_json()
    assert tree["leafAttributes"] == ["glossy_surface", "wavy_edges"]

    update_response = client.patch(
        f"/api/farms/{farm_id}/coffee-trees/{tree['id']}",
        json={"leaf_attributes": ["spots_or_discoloration"]},
        headers=_auth_headers(token),
    )
    assert update_response.status_code == 200
    assert update_response.get_json()["leafAttributes"] == ["spots_or_discoloration"]


def test_unknown_leaf_attributes_are_rejected(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={**_TREE_PAYLOAD, "leaf_attributes": ["sparkly"]},
        headers=_auth_headers(token),
    )
    assert response.status_code == 400


def test_a_tree_without_leaf_attributes_lists_none(client):
    token = _register_and_get_token(client)
    farm_id = _create_farm(client, token)

    response = client.post(f"/api/farms/{farm_id}/coffee-trees", json=_TREE_PAYLOAD, headers=_auth_headers(token))

    assert response.get_json()["leafAttributes"] == []
