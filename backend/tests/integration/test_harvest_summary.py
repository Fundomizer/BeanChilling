"""GET /api/farms/<id>/harvest-summary: what a roaster (no account) sees
about a farm's harvests -- the latest record and the estimated next harvest."""
_FARM_OWNER = {
    "first_name": "Robe",
    "last_name": "Abadecio",
    "email": "robe@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}


def _owner_and_farm(client):
    token = client.post("/api/auth/register", json=_FARM_OWNER).get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    farm = client.post("/api/farms", json={"name": "SAMCIS Coffee Plantation"}, headers=headers).get_json()
    return farm, headers


def _log(client, headers, farm_id, day, kg):
    response = client.post(
        "/api/harvests", json={"farm_id": farm_id, "harvest_date": day, "quantity": kg}, headers=headers
    )
    assert response.status_code == 201


def test_a_guest_sees_the_latest_harvest_and_the_estimate(client):
    farm, headers = _owner_and_farm(client)
    for day, kg in [("2025-05-06", 420), ("2026-04-20", 180), ("2026-05-18", 320)]:
        _log(client, headers, farm["farm_id"], day, kg)

    response = client.get(f"/api/farms/{farm['farm_id']}/harvest-summary")

    assert response.status_code == 200
    body = response.get_json()
    assert body["latest_harvest"] == {"harvest_date": "2026-05-18", "quantity_kg": 320}
    assert body["estimate"]["status"] == "estimated"
    assert (body["estimate"]["low_kg"], body["estimate"]["high_kg"]) == (420, 500)


def test_a_farm_with_one_season_says_not_enough_data(client):
    farm, headers = _owner_and_farm(client)
    _log(client, headers, farm["farm_id"], "2026-05-02", 210)

    body = client.get(f"/api/farms/{farm['farm_id']}/harvest-summary").get_json()

    assert body["latest_harvest"]["quantity_kg"] == 210
    assert body["estimate"]["status"] == "not_enough_data"


def test_a_farm_with_no_harvests_has_no_latest_harvest(client):
    farm, _headers = _owner_and_farm(client)

    body = client.get(f"/api/farms/{farm['farm_id']}/harvest-summary").get_json()

    assert body["latest_harvest"] is None
    assert body["estimate"]["status"] == "not_enough_data"


def test_an_unknown_farm_is_not_found(client):
    assert client.get("/api/farms/9999/harvest-summary").status_code == 404


def test_the_summary_lists_each_counted_season_with_its_records(client):
    # "How this is estimated" shows each season the estimate used and the
    # records behind its total (SCP-01: 420 kg; 180 + 320 = 500 kg)
    farm, headers = _owner_and_farm(client)
    for day, kg in [("2025-05-06", 420), ("2026-04-20", 180), ("2026-05-18", 320)]:
        _log(client, headers, farm["farm_id"], day, kg)

    body = client.get(f"/api/farms/{farm['farm_id']}/harvest-summary").get_json()

    assert body["seasons"] == [
        {"start": "2025-05-06", "end": "2025-05-06", "total_kg": 420,
         "records": [{"date": "2025-05-06", "kg": 420}]},
        {"start": "2026-04-20", "end": "2026-05-18", "total_kg": 500,
         "records": [{"date": "2026-04-20", "kg": 180}, {"date": "2026-05-18", "kg": 320}]},
    ]


def test_a_farm_with_no_harvests_lists_no_seasons(client):
    farm, _headers = _owner_and_farm(client)

    assert client.get(f"/api/farms/{farm['farm_id']}/harvest-summary").get_json()["seasons"] == []
