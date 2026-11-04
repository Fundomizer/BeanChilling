"""Farms get a short code (SCP-01) and trees a number among the trees of their
variety on that farm, shown as SCP-01-A001 / SCP-01-R001. The QR tag keeps
carrying the internal id."""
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


def _farm(client, headers, name="SAMCIS Coffee Plantation"):
    return client.post("/api/farms", json={"name": name}, headers=headers).get_json()


def _tree(client, headers, farm_id, name="Tree", type="arabica"):
    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={"name": name, "type": type, "date_planted": "2025-01-01", "lat": 16.4, "lng": 120.6},
        headers=headers,
    )
    assert response.status_code == 201
    return response.get_json()


def test_a_farm_gets_a_code_from_its_initials(client):
    headers = _owner(client)

    assert _farm(client, headers)["code"] == "SCP-01"


def test_a_second_farm_with_the_same_initials_gets_the_next_number(client):
    headers = _owner(client)
    _farm(client, headers)

    assert _farm(client, headers, "Sunny Cove Plot")["code"] == "SCP-02"


def test_the_code_does_not_change_when_the_farm_is_renamed(client):
    headers = _owner(client)
    farm = _farm(client, headers)

    renamed = client.patch(f"/api/farms/{farm['farm_id']}", json={"name": "Another Name"}, headers=headers).get_json()

    assert renamed["code"] == "SCP-01"


def test_trees_are_numbered_in_order_within_their_farm(client):
    headers = _owner(client)
    first, second = _farm(client, headers), _farm(client, headers, "Lower Plot")

    assert _tree(client, headers, first["farm_id"])["displayId"] == "SCP-01-A001"
    assert _tree(client, headers, first["farm_id"])["displayId"] == "SCP-01-A002"
    assert _tree(client, headers, second["farm_id"])["displayId"] == "LP-01-A001"


def test_a_deleted_trees_number_is_never_reused(client):
    headers = _owner(client)
    farm = _farm(client, headers)
    _tree(client, headers, farm["farm_id"])
    second = _tree(client, headers, farm["farm_id"])
    client.delete(f"/api/farms/{farm['farm_id']}/coffee-trees/{second['id']}", headers=headers)

    assert _tree(client, headers, farm["farm_id"])["displayId"] == "SCP-01-A003"


def test_the_qr_tag_still_carries_the_internal_id_and_roasters_see_the_code(client):
    headers = _owner(client)
    farm = _farm(client, headers)
    tree = _tree(client, headers, farm["farm_id"])

    guest = client.get(f"/api/coffee-trees/{tree['id']}").get_json()

    assert guest["qrCode"] == f"TREE-{tree['id']}"
    assert guest["displayId"] == "SCP-01-A001"


def test_arabica_and_robusta_are_counted_separately(client):
    headers = _owner(client)
    farm = _farm(client, headers)

    assert _tree(client, headers, farm["farm_id"], type="robusta")["displayId"] == "SCP-01-R001"
    assert _tree(client, headers, farm["farm_id"])["displayId"] == "SCP-01-A001"
    assert _tree(client, headers, farm["farm_id"])["displayId"] == "SCP-01-A002"
    assert _tree(client, headers, farm["farm_id"], type="robusta")["displayId"] == "SCP-01-R002"


def test_changing_a_trees_variety_moves_it_to_the_end_of_the_other_count(client):
    headers = _owner(client)
    farm = _farm(client, headers)
    _tree(client, headers, farm["farm_id"], type="robusta")
    tree = _tree(client, headers, farm["farm_id"])

    edited = client.patch(
        f"/api/farms/{farm['farm_id']}/coffee-trees/{tree['id']}", json={"type": "robusta"}, headers=headers
    ).get_json()

    assert edited["displayId"] == "SCP-01-R002"
    assert _tree(client, headers, farm["farm_id"])["displayId"] == "SCP-01-A002"
