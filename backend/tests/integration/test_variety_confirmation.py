"""Trees to confirm (Figma 667:1751): a tree saved with "Not sure" keeps the
AI's Arabica % and stays unconfirmed until the owner confirms its variety.
Confirming the other variety gives it the next number of that variety; Undo
puts the old code back."""
_OWNER = {
    "first_name": "Maria",
    "last_name": "Santos",
    "email": "maria.confirm@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}


def _owner(client):
    token = client.post("/api/auth/register", json=_OWNER).get_json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _farm(client, headers):
    return client.post("/api/farms", json={"name": "Oval Farm"}, headers=headers).get_json()


def _tree(client, headers, farm_id, **extra):
    body = {"type": "arabica", "lat": 16.4, "lng": 120.6, **extra}
    response = client.post(f"/api/farms/{farm_id}/coffee-trees", json=body, headers=headers)
    assert response.status_code == 201, response.get_json()
    return response.get_json()


def _patch(client, headers, farm_id, tree_id, body):
    return client.patch(f"/api/farms/{farm_id}/coffee-trees/{tree_id}", json=body, headers=headers)


def test_a_tree_saved_without_a_guess_counts_as_confirmed(client):
    headers = _owner(client)
    farm = _farm(client, headers)

    tree = _tree(client, headers, farm["farm_id"])

    assert tree["varietyConfirmed"] is True
    assert tree["aiArabicaPct"] is None


def test_a_not_sure_tree_keeps_the_ai_guess_and_is_unconfirmed(client):
    headers = _owner(client)
    farm = _farm(client, headers)

    tree = _tree(client, headers, farm["farm_id"], ai_arabica_pct=70, variety_confirmed=False)

    assert tree["varietyConfirmed"] is False
    assert tree["aiArabicaPct"] == 70
    assert tree["varietyConfirmedAt"] is None


def test_confirming_the_ai_pick_keeps_the_code(client):
    headers = _owner(client)
    farm = _farm(client, headers)
    tree = _tree(client, headers, farm["farm_id"], ai_arabica_pct=70, variety_confirmed=False)

    confirmed = _patch(client, headers, farm["farm_id"], tree["id"], {"type": "arabica", "variety_confirmed": True}).get_json()

    assert confirmed["varietyConfirmed"] is True
    assert confirmed["varietyConfirmedAt"] is not None
    assert confirmed["displayId"] == tree["displayId"]


def test_confirming_the_other_variety_moves_the_code_and_undo_puts_it_back(client):
    headers = _owner(client)
    farm = _farm(client, headers)
    _tree(client, headers, farm["farm_id"], type="robusta")
    tree = _tree(client, headers, farm["farm_id"], ai_arabica_pct=60, variety_confirmed=False)
    assert tree["displayId"] == "OF-01-A001"

    confirmed = _patch(client, headers, farm["farm_id"], tree["id"], {"type": "robusta", "variety_confirmed": True}).get_json()
    assert confirmed["displayId"] == "OF-01-R002"

    undone = _patch(
        client, headers, farm["farm_id"], tree["id"],
        {"type": "arabica", "variety_confirmed": False, "tree_number": tree["treeNumber"]},
    ).get_json()

    assert undone["displayId"] == "OF-01-A001"
    assert undone["varietyConfirmed"] is False
    assert undone["aiArabicaPct"] == 60


def test_a_number_held_by_another_tree_is_not_taken_back(client):
    headers = _owner(client)
    farm = _farm(client, headers)
    first = _tree(client, headers, farm["farm_id"])
    second = _tree(client, headers, farm["farm_id"], ai_arabica_pct=55, variety_confirmed=False)
    _patch(client, headers, farm["farm_id"], second["id"], {"type": "robusta", "variety_confirmed": True})

    # Asking for A001 back, which the first tree still holds, gets a fresh number instead
    undone = _patch(
        client, headers, farm["farm_id"], second["id"],
        {"type": "arabica", "variety_confirmed": False, "tree_number": first["treeNumber"]},
    ).get_json()

    assert undone["displayId"] == "OF-01-A003"


def test_the_owner_sees_the_next_free_numbers_and_a_guest_does_not(client):
    headers = _owner(client)
    farm = _farm(client, headers)
    _tree(client, headers, farm["farm_id"], type="robusta")

    mine = client.get(f"/api/farms/{farm['farm_id']}", headers=headers).get_json()
    guest = client.get(f"/api/farms/{farm['farm_id']}").get_json()

    assert mine["next_robusta_number"] == 2
    assert mine["next_arabica_number"] == 1
    assert "next_robusta_number" not in guest


def test_the_ai_share_must_be_a_percentage(client):
    headers = _owner(client)
    farm = _farm(client, headers)

    response = client.post(
        f"/api/farms/{farm['farm_id']}/coffee-trees",
        json={"type": "arabica", "lat": 16.4, "lng": 120.6, "ai_arabica_pct": 140},
        headers=headers,
    )

    assert response.status_code == 400
