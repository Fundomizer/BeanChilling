"""Integration tests for browsing farms without an account: every farm and
its trees can be read, but not who owns it, who it is shared with, or the
and nothing can be changed. Tree photos are shown (thesis Table 8)."""
_FARM_OWNER = {
    "first_name": "Robe",
    "last_name": "Abadecio",
    "email": "robe@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}


def _owner_with_a_farm_and_tree(client):
    token = client.post("/api/auth/register", json=_FARM_OWNER).get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    farm = client.post(
        "/api/farms", json={"name": "SAMCIS Plantation", "coordinates": [120.596, 16.4023]}, headers=headers
    ).get_json()
    tree = client.post(
        f"/api/farms/{farm['farm_id']}/coffee-trees",
        json={"name": "Arabica 1", "type": "arabica", "date_planted": "2022-08-04", "lat": 16.4023, "lng": 120.596},
        headers=headers,
    ).get_json()
    return farm, tree, headers


def test_a_guest_can_list_every_farm_without_owner_details(client):
    farm, _tree, _headers = _owner_with_a_farm_and_tree(client)

    response = client.get("/api/farms")

    assert response.status_code == 200
    farms = response.get_json()
    assert [f["farm_id"] for f in farms] == [farm["farm_id"]]
    assert farms[0]["access"] == "guest"
    assert farms[0]["owner_name"] is None
    assert farms[0]["farm_owner_id"] is None
    # Farms aren't shared with roaster accounts any more, so there is no access list to leak
    assert "permissions" not in farms[0]
    assert farms[0]["tree_count"] == 1


def test_a_guest_can_open_a_farm_and_its_trees(client):
    farm, tree, _headers = _owner_with_a_farm_and_tree(client)

    farm_response = client.get(f"/api/farms/{farm['farm_id']}")
    assert farm_response.status_code == 200
    assert farm_response.get_json()["access"] == "guest"

    trees_response = client.get(f"/api/farms/{farm['farm_id']}/coffee-trees")
    assert trees_response.status_code == 200
    trees = trees_response.get_json()
    assert [t["id"] for t in trees] == [tree["id"]]
    # this tree has no photos yet; trees with photos get URLs (test_photo_storage)
    assert trees[0]["treePhotoUrl"] is None


def test_a_guest_gets_404_for_a_missing_farm(client):
    assert client.get("/api/farms/999").status_code == 404
    assert client.get("/api/farms/999/coffee-trees").status_code == 404


def test_a_guest_cannot_change_farms_or_trees(client):
    farm, tree, _headers = _owner_with_a_farm_and_tree(client)

    assert client.post("/api/farms", json={"name": "Mine now"}).status_code == 401
    assert client.patch(f"/api/farms/{farm['farm_id']}", json={"name": "Renamed"}).status_code == 401
    assert client.delete(f"/api/farms/{farm['farm_id']}").status_code == 401
    assert client.post(
        f"/api/farms/{farm['farm_id']}/coffee-trees", json={"name": "x", "type": "arabica"}
    ).status_code == 401
    assert client.delete(f"/api/farms/{farm['farm_id']}/coffee-trees/{tree['id']}").status_code == 401


def test_signed_in_users_still_see_only_their_own_farms(client):
    _owner_with_a_farm_and_tree(client)
    other = {**_FARM_OWNER, "email": "other@samcis.test"}
    token = client.post("/api/auth/register", json=other).get_json()["access_token"]

    response = client.get("/api/farms", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    assert response.get_json() == []
