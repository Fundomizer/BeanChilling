"""Farm boundary: 15 m around the trees until the owner draws their own."""
_OWNER = {
    "first_name": "Maria",
    "last_name": "Santos",
    "email": "maria@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}


def _owner(client):
    token = client.post("/api/auth/register", json=_OWNER).get_json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _farm(client, headers):
    return client.post("/api/farms", json={"name": "SAMCIS Coffee Plantation"}, headers=headers).get_json()["farm_id"]


def _tree(client, headers, farm_id, lat, lng):
    client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={"name": "T", "type": "arabica", "date_planted": "2025-01-01", "lat": lat, "lng": lng},
        headers=headers,
    )


def _ring(client, farm_id, headers=None):
    return client.get(f"/api/farms/{farm_id}/boundary", headers=headers or {}).get_json()


def test_no_trees_means_no_outline_yet(client):
    headers = _owner(client)
    farm_id = _farm(client, headers)

    assert _ring(client, farm_id) == {"polygon": None, "edited": False}


def test_the_outline_wraps_the_trees_by_about_15_metres(client):
    headers = _owner(client)
    farm_id = _farm(client, headers)
    _tree(client, headers, farm_id, 16.4000, 120.6000)
    _tree(client, headers, farm_id, 16.4010, 120.6000)  # about 111 m north

    result = _ring(client, farm_id)  # readable without signing in

    assert result["edited"] is False
    polygon = result["polygon"]
    assert polygon[0] == polygon[-1]
    lats = [lat for _, lat in polygon]
    # 15 m is 0.000135 degrees of latitude
    assert abs(min(lats) - (16.4000 - 0.000135)) < 0.00002
    assert abs(max(lats) - (16.4010 + 0.000135)) < 0.00002


def test_the_outline_follows_a_new_tree(client):
    headers = _owner(client)
    farm_id = _farm(client, headers)
    _tree(client, headers, farm_id, 16.4000, 120.6000)
    before = _ring(client, farm_id)["polygon"]

    _tree(client, headers, farm_id, 16.4050, 120.6000)

    assert max(lat for _, lat in _ring(client, farm_id)["polygon"]) > max(lat for _, lat in before) + 0.004


def test_the_owner_can_draw_their_own_and_it_stays_when_trees_change(client):
    headers = _owner(client)
    farm_id = _farm(client, headers)
    _tree(client, headers, farm_id, 16.4000, 120.6000)
    drawn = [[120.59, 16.39], [120.61, 16.39], [120.61, 16.41], [120.59, 16.41]]

    response = client.put(f"/api/farms/{farm_id}/boundary", json={"polygon": drawn}, headers=headers)

    assert response.status_code == 200
    assert response.get_json()["edited"] is True
    _tree(client, headers, farm_id, 16.4500, 120.6000)
    kept = _ring(client, farm_id)
    assert kept["edited"] is True
    assert kept["polygon"] == drawn + [drawn[0]]


def test_reset_goes_back_to_the_automatic_outline(client):
    headers = _owner(client)
    farm_id = _farm(client, headers)
    _tree(client, headers, farm_id, 16.4000, 120.6000)
    client.put(
        f"/api/farms/{farm_id}/boundary",
        json={"polygon": [[120.59, 16.39], [120.61, 16.39], [120.61, 16.41]]},
        headers=headers,
    )

    result = client.delete(f"/api/farms/{farm_id}/boundary", headers=headers).get_json()

    assert result["edited"] is False
    assert result["polygon"] is not None


def test_a_bad_outline_is_refused(client):
    headers = _owner(client)
    farm_id = _farm(client, headers)

    two = client.put(f"/api/farms/{farm_id}/boundary", json={"polygon": [[120.5, 16.4], [120.6, 16.4]]}, headers=headers)
    same = client.put(f"/api/farms/{farm_id}/boundary", json={"polygon": [[120.5, 16.4]] * 4}, headers=headers)
    off_map = client.put(
        f"/api/farms/{farm_id}/boundary", json={"polygon": [[500, 16.4], [120.6, 16.4], [120.7, 16.5]]}, headers=headers
    )

    assert two.status_code == same.status_code == off_map.status_code == 400


def test_only_the_owner_can_change_it(client):
    headers = _owner(client)
    farm_id = _farm(client, headers)
    other = {**_OWNER, "email": "other@samcis.test"}
    token = client.post("/api/auth/register", json=other).get_json()["access_token"]
    stranger = {"Authorization": f"Bearer {token}"}
    ring = {"polygon": [[120.59, 16.39], [120.61, 16.39], [120.61, 16.41]]}

    assert client.put(f"/api/farms/{farm_id}/boundary", json=ring, headers=stranger).status_code == 404
    assert client.delete(f"/api/farms/{farm_id}/boundary", headers=stranger).status_code == 404
    assert client.put(f"/api/farms/{farm_id}/boundary", json=ring).status_code == 401
