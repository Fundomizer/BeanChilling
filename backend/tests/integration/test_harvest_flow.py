"""Integration tests for harvest logging (the Log Harvest / Harvest Records
screens): create, list, view and edit a harvest record against a farm the
signed-in owner actually owns.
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


def _token(client, user=_FARM_OWNER):
    # Roasters can no longer register; an existing roaster account is made directly
    if user.get("type") == "coffee_roaster":
        return legacy_roaster_token(user)
    return client.post("/api/auth/register", json=user).get_json()["access_token"]


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def _farm(client, token):
    return client.post("/api/farms", json={"name": "Harvest Farm"}, headers=_headers(token)).get_json()


def _harvest_body(farm_id, **overrides):
    return {
        "farm_id": farm_id,
        "harvest_date": "2026-09-15",
        "quantity": 240,
        "unit": "kg",
        "quality_grade": "Grade A",
        "harvest_method": "Hand-picked",
        "notes": "First pick",
        **overrides,
    }


def test_farm_owner_can_log_and_list_a_harvest(client):
    token = _token(client)
    farm = _farm(client, token)

    created = client.post("/api/harvests", json=_harvest_body(farm["farm_id"]), headers=_headers(token))

    assert created.status_code == 201
    body = created.get_json()
    assert body["farm_name"] == "Harvest Farm"
    assert body["quantity"] == 240.0
    assert body["quality_grade"] == "Grade A"
    assert body["notes"] == "First pick"

    listed = client.get("/api/harvests", headers=_headers(token)).get_json()
    assert [h["harvest_id"] for h in listed] == [body["harvest_id"]]


def test_selling_price_is_no_longer_accepted_or_returned(client):
    # Adviser feedback: remove price. A client still sending one is ignored.
    token = _token(client)
    farm_id = _farm(client, token)["farm_id"]

    body = client.post(
        "/api/harvests", json=_harvest_body(farm_id, selling_price=185.50), headers=_headers(token)
    ).get_json()

    assert "selling_price" not in body
    viewed = client.get(f"/api/harvests/{body['harvest_id']}", headers=_headers(token)).get_json()
    assert "selling_price" not in viewed


def test_a_harvest_needs_only_farm_date_and_quantity(client):
    # The Log harvest screen asks for farm, date and kg only.
    token = _token(client)
    farm_id = _farm(client, token)["farm_id"]

    response = client.post(
        "/api/harvests",
        json={"farm_id": farm_id, "harvest_date": "2026-05-18", "quantity": 320},
        headers=_headers(token),
    )

    assert response.status_code == 201
    body = response.get_json()
    assert body["unit"] == "kg"
    assert body["quantity"] == 320.0


def test_editing_a_harvest_keeps_fields_that_were_not_sent(client):
    token = _token(client)
    farm_id = _farm(client, token)["farm_id"]
    created = client.post("/api/harvests", json=_harvest_body(farm_id), headers=_headers(token)).get_json()

    edited = client.patch(
        f"/api/harvests/{created['harvest_id']}",
        json={"farm_id": farm_id, "harvest_date": "2026-09-16", "quantity": 250},
        headers=_headers(token),
    ).get_json()

    assert edited["quantity"] == 250.0
    assert edited["quality_grade"] == created["quality_grade"]
    assert edited["unit"] == created["unit"]


def test_harvests_are_listed_newest_first(client):
    token = _token(client)
    farm_id = _farm(client, token)["farm_id"]
    for date in ("2026-01-01", "2026-03-01", "2026-02-01"):
        client.post("/api/harvests", json=_harvest_body(farm_id, harvest_date=date), headers=_headers(token))

    dates = [h["harvest_date"] for h in client.get("/api/harvests", headers=_headers(token)).get_json()]

    assert dates == ["2026-03-01", "2026-02-01", "2026-01-01"]


def test_harvest_can_be_viewed_and_edited(client):
    token = _token(client)
    farm_id = _farm(client, token)["farm_id"]
    harvest_id = client.post(
        "/api/harvests", json=_harvest_body(farm_id), headers=_headers(token)
    ).get_json()["harvest_id"]

    edited = client.patch(
        f"/api/harvests/{harvest_id}",
        json=_harvest_body(farm_id, quantity=300, quality_grade="Grade B", notes="Updated"),
        headers=_headers(token),
    )

    assert edited.status_code == 200
    assert edited.get_json()["quantity"] == 300.0
    viewed = client.get(f"/api/harvests/{harvest_id}", headers=_headers(token)).get_json()
    assert viewed["quality_grade"] == "Grade B"
    assert viewed["notes"] == "Updated"


def test_cannot_log_a_harvest_against_someone_elses_farm(client):
    owner_token = _token(client)
    farm_id = _farm(client, owner_token)["farm_id"]
    other_token = _token(client, user={**_FARM_OWNER, "email": "someone.else@samcis.test"})

    response = client.post("/api/harvests", json=_harvest_body(farm_id), headers=_headers(other_token))

    assert response.status_code == 404


def test_cannot_view_or_edit_someone_elses_harvest(client):
    owner_token = _token(client)
    farm_id = _farm(client, owner_token)["farm_id"]
    harvest_id = client.post(
        "/api/harvests", json=_harvest_body(farm_id), headers=_headers(owner_token)
    ).get_json()["harvest_id"]
    other_token = _token(client, user={**_FARM_OWNER, "email": "someone.else@samcis.test"})

    viewed = client.get(f"/api/harvests/{harvest_id}", headers=_headers(other_token))
    edited = client.patch(
        f"/api/harvests/{harvest_id}", json=_harvest_body(farm_id), headers=_headers(other_token)
    )

    assert viewed.status_code == 404
    assert edited.status_code == 404
    assert client.get("/api/harvests", headers=_headers(other_token)).get_json() == []


def test_coffee_roaster_cannot_log_a_harvest(client):
    owner_token = _token(client)
    farm_id = _farm(client, owner_token)["farm_id"]
    roaster_token = _token(client, user=_ROASTER)

    response = client.post("/api/harvests", json=_harvest_body(farm_id), headers=_headers(roaster_token))

    assert response.status_code == 403


def test_harvest_validation_rejects_bad_input(client):
    token = _token(client)
    farm_id = _farm(client, token)["farm_id"]

    negative = client.post("/api/harvests", json=_harvest_body(farm_id, quantity=-5), headers=_headers(token))
    bad_date = client.post(
        "/api/harvests", json=_harvest_body(farm_id, harvest_date="09/15/2026"), headers=_headers(token)
    )
    missing = client.post("/api/harvests", json={"farm_id": farm_id}, headers=_headers(token))

    assert negative.status_code == bad_date.status_code == missing.status_code == 400
    assert negative.get_json()["error"] == "validation_error"


def test_harvest_options_are_served(client):
    token = _token(client)

    body = client.get("/api/harvests/options", headers=_headers(token)).get_json()

    assert "kg" in body["units"]
    assert body["quality_grades"]
    assert body["harvest_methods"]


def test_harvest_endpoints_require_a_token(client):
    assert client.get("/api/harvests").status_code == 401
    assert client.post("/api/harvests", json={}).status_code == 401
