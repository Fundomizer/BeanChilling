"""QA 2026-11-10 round 2: a farm with a 255-character name failed with a 500,
because its activity log title ("Farm added - <name>") didn't fit."""
from tests.integration.test_farm_boundary import _owner


def test_a_255_character_farm_name_saves(client):
    headers = _owner(client)
    name = "N" * 255
    response = client.post(
        "/api/farms",
        json={"name": name, "coordinates": [120.6, 16.4], "address": "Baguio"},
        headers=headers,
    )
    assert response.status_code == 201, response.get_json()
    logs = client.get("/api/activity-logs", headers=headers).get_json()
    titles = [log["title"] for log in logs]
    farm_added = [t for t in titles if t.startswith("Farm added")]
    assert farm_added, titles
    assert all(len(t) <= 255 for t in farm_added)
