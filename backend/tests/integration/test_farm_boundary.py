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


_NEIGHBOUR = {**_OWNER, "email": "pedro@samcis.test", "first_name": "Pedro"}


def _inside(point, ring):
    """Even-odd point-in-polygon on [lng, lat] rings."""
    x, y = point
    inside = False
    for i in range(len(ring) - 1):
        (x1, y1), (x2, y2) = ring[i], ring[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


def test_where_outlines_overlap_the_farm_with_the_nearest_tree_keeps_the_ground(client):
    """Two farms whose drawn outlines share a strip: each keeps the half nearer its own trees."""
    headers_a = _owner(client)
    farm_a = _farm(client, headers_a)
    _tree(client, headers_a, farm_a, 16.4000, 120.6000)
    token_b = client.post("/api/auth/register", json=_NEIGHBOUR).get_json()["access_token"]
    headers_b = {"Authorization": f"Bearer {token_b}"}
    farm_b = client.post("/api/farms", json={"name": "Next door"}, headers=headers_b).get_json()["farm_id"]
    _tree(client, headers_b, farm_b, 16.4000, 120.6010)  # about 107 m east of A's tree

    # Both owners draw the same square that spans both trees
    square = [[120.5995, 16.3995], [120.6015, 16.3995], [120.6015, 16.4005], [120.5995, 16.4005], [120.5995, 16.3995]]
    client.put(f"/api/farms/{farm_a}/boundary", json={"polygon": square}, headers=headers_a)
    client.put(f"/api/farms/{farm_b}/boundary", json={"polygon": square}, headers=headers_b)

    a = _ring(client, farm_a)
    b = _ring(client, farm_b)
    assert a["polygon"] == square  # the outline itself is untouched
    near_a, near_b = (120.6001, 16.4000), (120.6009, 16.4000)
    assert any(_inside(near_a, piece) for piece in a["claimed"])
    assert not any(_inside(near_b, piece) for piece in a["claimed"])
    assert any(_inside(near_b, piece) for piece in b["claimed"])
    assert not any(_inside(near_a, piece) for piece in b["claimed"])


def test_a_farm_with_no_neighbour_keeps_its_whole_outline(client):
    headers = _owner(client)
    farm_id = _farm(client, headers)
    _tree(client, headers, farm_id, 16.4000, 120.6000)

    result = _ring(client, farm_id)
    assert result["claimed"] == [result["polygon"]]


def test_a_crossing_or_flat_outline_is_refused(client):
    """QA 2026-11-09 B2: a bow-tie outline was saved."""
    headers = _owner(client)
    farm_id = _farm(client, headers)
    bow_tie = [[120.59, 16.39], [120.61, 16.41], [120.61, 16.39], [120.59, 16.41]]
    flat = [[120.59, 16.39], [120.60, 16.40], [120.61, 16.41]]

    for ring in (bow_tie, flat):
        response = client.put(f"/api/farms/{farm_id}/boundary", json={"polygon": ring}, headers=headers)
        assert response.status_code == 400
        assert response.get_json()["error"] == "validation_error"
    assert _ring(client, farm_id)["edited"] is False


def test_the_pieces_a_farm_keeps_do_not_overlap(client):
    """Robe, Nov 12: with a neighbour nearby, each of a farm's 120 trees got
    nearly the whole outline as its piece, drawn on top of each other as
    glitchy triangles. Each point of the outline now sits in one piece at most."""
    headers_a = _owner(client)
    farm_a = _farm(client, headers_a)
    for i in range(4):
        _tree(client, headers_a, farm_a, 16.4000 + i * 0.00005, 120.6000)
    token_b = client.post("/api/auth/register", json=_NEIGHBOUR).get_json()["access_token"]
    headers_b = {"Authorization": f"Bearer {token_b}"}
    farm_b = client.post("/api/farms", json={"name": "Next door"}, headers=headers_b).get_json()["farm_id"]
    _tree(client, headers_b, farm_b, 16.4000, 120.6010)
    square = [[120.5995, 16.3995], [120.6015, 16.3995], [120.6015, 16.4005], [120.5995, 16.4005], [120.5995, 16.3995]]
    client.put(f"/api/farms/{farm_a}/boundary", json={"polygon": square}, headers=headers_a)

    pieces = _ring(client, farm_a)["claimed"]
    for x in range(1, 20):
        for y in range(1, 10):
            point = (120.5995 + x * 0.0001, 16.3995 + y * 0.0001)
            assert sum(_inside(point, piece) for piece in pieces) <= 1
