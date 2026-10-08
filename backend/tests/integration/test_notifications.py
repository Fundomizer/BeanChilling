"""Notifications (thesis Figures 8 and 28: the bell on the Home screen opens a
page of important alerts and updates).

They are a per-user view of the activity log rather than a table of their own
(services/notification_service.py), so these tests drive the real flows that
write the log and read the result back over the API.
"""
_OWNER = {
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

_OTHER_ROASTER = {**_ROASTER, "first_name": "Other", "last_name": "Roaster", "email": "other.roaster@samcis.test"}


def _token(client, user):
    return client.post("/api/auth/register", json=user).get_json()["access_token"]


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def _farm(client, owner_token, **body):
    response = client.post("/api/farms", json={"name": "Highland Farm", **body}, headers=_headers(owner_token))
    assert response.status_code == 201, response.get_json()
    return response.get_json()


def _tree(client, owner_token, farm_id, name="Arabica 1"):
    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={"name": name, "type": "arabica", "date_planted": "2025-01-01", "lat": 16.4, "lng": 120.6},
        headers=_headers(owner_token),
    )
    assert response.status_code == 201, response.get_json()


def _harvest(client, owner_token, farm_id):
    response = client.post(
        "/api/harvests",
        json={
            "farm_id": farm_id,
            "harvest_date": "2026-09-01",
            "quantity": 40,
            "unit": "kg",
            "quality_grade": "Grade A",
            "harvest_method": "Hand-picked",
        },
        headers=_headers(owner_token),
    )
    assert response.status_code == 201, response.get_json()


def _notifications(client, token):
    response = client.get("/api/notifications", headers=_headers(token))
    assert response.status_code == 200
    return response.get_json()


def _titles(client, token):
    return [item["title"] for item in _notifications(client, token)["items"]]


def test_the_notifications_need_a_login(client):
    assert client.get("/api/notifications").status_code == 401


def test_a_new_account_has_nothing_to_be_told(client):
    owner = _token(client, _OWNER)

    assert _notifications(client, owner) == {"enabled": True, "items": []}


# --- farm owners ----------------------------------------------------------


def test_an_owners_own_everyday_actions_are_not_notifications(client):
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)
    _tree(client, owner, farm["farm_id"])
    _harvest(client, owner, farm["farm_id"])

    assert _notifications(client, owner)["items"] == []


def test_a_failed_login_on_an_account_is_an_alert_to_its_owner(client):
    owner = _token(client, _OWNER)
    client.post("/api/auth/login", json={"email": _OWNER["email"], "password": "wrong-password"})

    items = _notifications(client, owner)["items"]

    assert [item["title"] for item in items] == ["Failed Login Attempt"]
    assert items[0]["topic"] == "security"


def test_changing_the_password_is_an_alert(client):
    owner = _token(client, _OWNER)
    response = client.patch(
        "/api/users/me/password",
        json={"current_password": _OWNER["password"], "new_password": "a-new-password-1"},
        headers=_headers(owner),
    )
    assert response.status_code == 204

    assert _titles(client, owner) == ["Password Changed"]


# --- roasters -------------------------------------------------------------


def test_a_roaster_is_told_when_a_farm_is_shared_with_them(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    _farm(client, owner, permissions=[_ROASTER["email"]])

    items = _notifications(client, roaster)["items"]

    assert [item["title"] for item in items] == ["Farm shared with you - Highland Farm"]
    assert items[0]["description"] == "Robe Abadecio shared Highland Farm with you."
    assert items[0]["topic"] == "farm"


def test_a_roaster_is_told_what_the_owner_records_on_a_shared_farm(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner, permissions=[_ROASTER["email"]])
    _tree(client, owner, farm["farm_id"], name="Tree A")
    _harvest(client, owner, farm["farm_id"])

    items = _notifications(client, roaster)["items"]
    by_title = {item["title"]: item for item in items}

    assert "New plant added - Tree A" in by_title
    assert by_title["New plant added - Tree A"]["topic"] == "farm"
    harvest = next(item for item in items if item["category"] == "record")
    assert harvest["topic"] == "harvest"


def test_the_newest_notification_comes_first(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner, permissions=[_ROASTER["email"]])
    _tree(client, owner, farm["farm_id"], name="Tree A")
    _tree(client, owner, farm["farm_id"], name="Tree B")

    titles = _titles(client, roaster)

    assert titles[:2] == ["New plant added - Tree B", "New plant added - Tree A"]
    assert titles[-1] == "Farm shared with you - Highland Farm"


def test_a_roaster_is_told_when_a_farm_stops_being_shared(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner, permissions=[_ROASTER["email"]])
    client.patch(f"/api/farms/{farm['farm_id']}", json={"permissions": []}, headers=_headers(owner))

    assert "Farm access removed - Highland Farm" in _titles(client, roaster)


def test_a_roaster_hears_nothing_about_a_farm_that_is_not_shared_with_them(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    private = _farm(client, owner, name="Private Farm")
    _tree(client, owner, private["farm_id"])
    _harvest(client, owner, private["farm_id"])

    assert _notifications(client, roaster)["items"] == []


def test_another_roasters_access_is_not_leaked_to_a_roaster_on_the_same_farm(client):
    owner = _token(client, _OWNER)
    first = _token(client, _ROASTER)
    other = _token(client, _OTHER_ROASTER)
    farm = _farm(client, owner, permissions=[_ROASTER["email"]])
    client.patch(
        f"/api/farms/{farm['farm_id']}",
        json={"permissions": [_ROASTER["email"], _OTHER_ROASTER["email"]]},
        headers=_headers(owner),
    )

    assert _titles(client, first) == ["Farm shared with you - Highland Farm"]
    assert _titles(client, other) == ["Farm shared with you - Highland Farm"]
    everything = " ".join(item["description"] for item in _notifications(client, first)["items"])
    assert "Other Roaster" not in everything


def test_a_roasters_own_activity_is_not_a_notification_to_them(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    _farm(client, owner, permissions=[_ROASTER["email"]])
    client.post("/api/auth/login", json={"email": _ROASTER["email"], "password": _ROASTER["password"]})

    assert _titles(client, roaster) == ["Farm shared with you - Highland Farm"]


# --- the switch -----------------------------------------------------------


def test_turning_notifications_off_hides_them(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    _farm(client, owner, permissions=[_ROASTER["email"]])
    assert _notifications(client, roaster)["items"]

    client.patch("/api/settings/notifications", json={"enabled": False}, headers=_headers(roaster))

    assert _notifications(client, roaster) == {"enabled": False, "items": []}

    client.patch("/api/settings/notifications", json={"enabled": True}, headers=_headers(roaster))
    assert _notifications(client, roaster)["items"]
