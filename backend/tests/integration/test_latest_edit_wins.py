"""Two edits of the same record cross (one made offline, synced later): the
one made last is kept, with no prompt and no error.

The edit times are in 2027 because a new record is stamped with "now" and an
edit older than that is, correctly, dropped."""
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


def _tree(client, headers):
    farm = client.post("/api/farms", json={"name": "SAMCIS Coffee Plantation"}, headers=headers).get_json()
    tree = client.post(
        f"/api/farms/{farm['farm_id']}/coffee-trees",
        json={"name": "Old name", "type": "arabica", "date_planted": "2025-01-01", "lat": 16.4, "lng": 120.6},
        headers=headers,
    ).get_json()
    return f"/api/farms/{farm['farm_id']}/coffee-trees/{tree['id']}"


def _harvest(client, headers):
    farm = client.post("/api/farms", json={"name": "SAMCIS Coffee Plantation"}, headers=headers).get_json()
    harvest = client.post(
        "/api/harvests",
        json={"farm_id": farm["farm_id"], "harvest_date": "2026-05-01", "quantity": 100},
        headers=headers,
    ).get_json()
    return f"/api/harvests/{harvest['harvest_id']}", farm["farm_id"]


def test_an_edit_made_earlier_but_synced_later_is_dropped(client):
    headers = _owner(client)
    url = _tree(client, headers)
    client.patch(url, json={"name": "Tuesday online", "edited_at": "2027-10-28T10:00:00Z"}, headers=headers)

    late = client.patch(url, json={"name": "Monday offline", "edited_at": "2027-10-27T10:00:00+08:00"}, headers=headers)

    assert late.status_code == 200
    assert late.get_json()["name"] == "Tuesday online"


def test_a_newer_edit_applies_whatever_order_they_arrive(client):
    headers = _owner(client)
    url = _tree(client, headers)
    client.patch(url, json={"name": "Monday", "edited_at": "2027-10-27T10:00:00Z"}, headers=headers)

    newer = client.patch(url, json={"name": "Wednesday", "edited_at": "2027-10-29T10:00:00Z"}, headers=headers)

    assert newer.get_json()["name"] == "Wednesday"
    assert newer.get_json()["editedAt"] == "2027-10-29T10:00:00Z"


def test_an_edit_without_a_time_counts_as_now_and_wins(client):
    headers = _owner(client)
    url = _tree(client, headers)
    client.patch(url, json={"name": "Dated", "edited_at": "2027-10-29T10:00:00Z"}, headers=headers)

    assert client.patch(url, json={"name": "Online now"}, headers=headers).get_json()["name"] == "Online now"


def test_harvest_records_work_the_same_way(client):
    headers = _owner(client)
    url, farm_id = _harvest(client, headers)
    # The harvest PATCH takes the whole form, like the Log harvest screen sends it
    body = {"farm_id": farm_id, "harvest_date": "2026-05-01", "quantity": 300, "edited_at": "2027-10-28T10:00:00Z"}
    client.patch(url, json=body, headers=headers)

    late = client.patch(url, json={**body, "quantity": 200, "edited_at": "2027-10-27T10:00:00Z"}, headers=headers)

    assert late.get_json()["quantity"] == 300


def test_a_new_record_can_carry_an_edit_time_without_breaking(client):
    headers = _owner(client)
    farm = client.post("/api/farms", json={"name": "F"}, headers=headers).get_json()

    response = client.post(
        "/api/harvests",
        json={"farm_id": farm["farm_id"], "harvest_date": "2026-05-01", "quantity": 1, "edited_at": "2027-10-27T10:00:00Z"},
        headers=headers,
    )

    assert response.status_code == 201
    assert response.get_json()["edited_at"] is not None
