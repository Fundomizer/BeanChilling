"""Integration tests for the read-side endpoints the Home, Harvest and Profile
screens run on: the dashboard, the activity log, the harvest overview, the
signed-in user's profile and their notification switch.
"""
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
    return client.post("/api/auth/register", json=user).get_json()["access_token"]


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def _farm(client, token, name="Highland Farm"):
    return client.post("/api/farms", json={"name": name}, headers=_headers(token)).get_json()["farm_id"]


def _tree(client, token, farm_id, variety, date_planted="2025-01-01"):
    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={"name": f"{variety} 1", "type": variety, "date_planted": date_planted, "lat": 16.4, "lng": 120.6},
        headers=_headers(token),
    )
    assert response.status_code == 201


def _harvest(client, token, farm_id, quantity, unit="kg", date="2026-09-15"):
    response = client.post(
        "/api/harvests",
        json={
            "farm_id": farm_id,
            "harvest_date": date,
            "quantity": quantity,
            "unit": unit,
            "quality_grade": "Grade A",
            "harvest_method": "Hand-picked",
        },
        headers=_headers(token),
    )
    assert response.status_code == 201


def _stats(dashboard):
    return {stat["id"]: stat["body"] for stat in dashboard["stats"]}


# --- dashboard -------------------------------------------------------------


def test_dashboard_summarizes_the_owners_farms_and_trees(client):
    token = _token(client)
    farm_id = _farm(client, token)
    _farm(client, token, name="Second Farm")
    for variety in ("arabica", "arabica", "arabica", "robusta"):
        _tree(client, token, farm_id, variety)

    dashboard = client.get("/api/dashboard", headers=_headers(token)).get_json()
    stats = _stats(dashboard)

    assert dashboard["role"] == "farm_owner"
    assert dashboard["user_name"] == "Robe Abadecio"
    assert dashboard["context_line"] == "2 farms"
    assert stats["total-plants"]["value"] == "4"
    assert stats["farms"]["value"] == "2"
    assert stats["arabica"]["value"] == "3"
    assert stats["arabica"]["trend"]["value"] == "75%"
    assert stats["robusta"]["trend"]["value"] == "25%"
    assert [action["id"] for action in dashboard["quick_actions"]] == ["log-harvest", "scan-leaf"]


def test_dashboard_for_a_new_owner_is_empty_but_well_formed(client):
    token = _token(client)

    dashboard = client.get("/api/dashboard", headers=_headers(token)).get_json()
    stats = _stats(dashboard)

    assert dashboard["context_line"] == "No farms yet"
    assert stats["total-plants"]["value"] == "0"
    assert stats["arabica"]["trend"]["value"] == "0%"


def test_dashboard_counts_trees_planted_this_month(client):
    from datetime import date

    token = _token(client)
    farm_id = _farm(client, token)
    _tree(client, token, farm_id, "arabica", date_planted=date.today().isoformat())
    _tree(client, token, farm_id, "arabica", date_planted="2020-01-01")

    trend = _stats(client.get("/api/dashboard", headers=_headers(token)).get_json())["total-plants"]["trend"]

    assert trend["value"] == "1"
    assert trend["direction"] == "up"


def test_dashboard_for_a_roaster_with_no_access_is_empty_and_has_no_quick_actions(client):
    token = _token(client, user=_ROASTER)

    dashboard = client.get("/api/dashboard", headers=_headers(token)).get_json()

    assert dashboard["role"] == "coffee_roaster"
    assert dashboard["context_line"] == "No farms yet"
    assert {stat["id"]: stat["body"]["value"] for stat in dashboard["stats"]}["farms"] == "0"
    assert dashboard["quick_actions"] == []


# --- activity log ----------------------------------------------------------


def test_activity_log_records_what_the_user_does_newest_first(client):
    token = _token(client)
    farm_id = _farm(client, token, name="Log Farm")
    _tree(client, token, farm_id, "arabica")
    _harvest(client, token, farm_id, 12)

    logs = client.get("/api/activity-logs", headers=_headers(token)).get_json()

    categories = [log["category"] for log in logs]
    assert categories == ["record", "tree", "farm", "signup"]
    assert logs[0]["title"] == "Harvest logged - 12kg"
    assert logs[2]["title"] == "Farm added - Log Farm"
    assert logs[0]["farm_id"] == farm_id
    assert len(logs[0]["time"]) == 8  # HH:MM:SS, which the frontend stitches into an instant


def test_activity_log_only_shows_the_current_users_entries(client):
    owner_token = _token(client)
    _farm(client, owner_token)
    other_token = _token(client, user={**_FARM_OWNER, "email": "someone.else@samcis.test"})

    logs = client.get("/api/activity-logs", headers=_headers(other_token)).get_json()

    assert [log["category"] for log in logs] == ["signup"]


def test_editing_and_deleting_a_farm_are_logged(client):
    token = _token(client)
    farm_id = _farm(client, token, name="Doomed Farm")
    client.patch(f"/api/farms/{farm_id}", json={"name": "Renamed Farm"}, headers=_headers(token))
    client.delete(f"/api/farms/{farm_id}", headers=_headers(token))

    titles = [log["title"] for log in client.get("/api/activity-logs", headers=_headers(token)).get_json()]

    assert titles[0] == "Farm removed - Renamed Farm"
    assert "Farm info updated - Renamed Farm" in titles


def test_activity_log_requires_a_token(client):
    assert client.get("/api/activity-logs").status_code == 401


# --- harvest overview ------------------------------------------------------


def test_harvest_overview_totals_yield_per_farm_in_kilograms(client):
    token = _token(client)
    big_farm = _farm(client, token, name="Big Farm")
    small_farm = _farm(client, token, name="Small Farm")
    _harvest(client, token, big_farm, 100, unit="kg")
    _harvest(client, token, big_farm, 100, unit="lbs")
    _harvest(client, token, small_farm, 1, unit="sacks")

    overview = client.get("/api/harvests/overview", headers=_headers(token)).get_json()

    assert [row["farm_name"] for row in overview["yields"]] == ["Big Farm", "Small Farm"]
    assert overview["yields"][0]["total_kg"] == 145.36  # 100 kg + 100 lbs
    assert overview["yields"][1]["total_kg"] == 60.0  # one 60 kg sack


def test_harvest_overview_summary_lists_the_latest_records(client):
    token = _token(client)
    farm_id = _farm(client, token)
    for day in range(1, 8):
        _harvest(client, token, farm_id, day, date=f"2026-09-{day:02d}")

    summary = client.get("/api/harvests/overview", headers=_headers(token)).get_json()["summary"]

    assert len(summary) == 5
    assert summary[0]["period_label"] == "Sep 07, 2026"
    assert summary[0]["quantity"] == 7.0


def test_harvest_overview_is_empty_for_someone_with_no_harvests(client):
    token = _token(client)

    assert client.get("/api/harvests/overview", headers=_headers(token)).get_json() == {
        "yields": [],
        "summary": [],
    }


# --- profile ---------------------------------------------------------------


def test_users_me_returns_the_profile_shape_the_app_expects(client):
    token = _token(client)

    profile = client.get("/api/users/me", headers=_headers(token)).get_json()

    assert profile == {
        "first_name": "Robe",
        "last_name": "Abadecio",
        "type": "farm_owner",
        "email": "robe@samcis.test",
        "phone_number": "",
        "address": "",
        "city_province": "",
    }


def test_profile_can_be_edited_and_the_edit_is_logged(client):
    token = _token(client)

    response = client.patch(
        "/api/users/me",
        json={
            "first_name": "Roberto",
            "last_name": "Abadecio",
            "email": "robe@samcis.test",
            "phone_number": "09123456789",
            "address": "Km 5",
            "city_province": "Baguio, Benguet",
        },
        headers=_headers(token),
    )

    assert response.status_code == 200
    saved = client.get("/api/users/me", headers=_headers(token)).get_json()
    assert saved["first_name"] == "Roberto"
    assert saved["city_province"] == "Baguio, Benguet"
    latest = client.get("/api/activity-logs", headers=_headers(token)).get_json()[0]
    assert (latest["title"], latest["category"]) == ("Profile Updated", "profile")


def test_profile_email_cannot_be_changed_to_one_already_registered(client):
    _token(client, user={**_FARM_OWNER, "email": "taken@samcis.test"})
    token = _token(client)

    response = client.patch("/api/users/me", json={"email": "taken@samcis.test"}, headers=_headers(token))

    assert response.status_code == 409
    assert response.get_json()["error"] == "email_already_registered"


def test_profile_rejects_an_invalid_email(client):
    token = _token(client)

    response = client.patch("/api/users/me", json={"email": "not-an-email"}, headers=_headers(token))

    assert response.status_code == 400


def test_profile_accepts_a_single_word_name(client):
    token = _token(client)

    response = client.patch(
        "/api/users/me", json={"first_name": "Robe", "last_name": ""}, headers=_headers(token)
    )

    assert response.status_code == 200


# --- change password (Figure 25/40) -----------------------------------------


def test_password_can_be_changed_and_the_change_is_logged(client):
    token = _token(client)

    response = client.patch(
        "/api/users/me/password",
        json={"current_password": "hunter2222", "new_password": "newpassword123"},
        headers=_headers(token),
    )
    assert response.status_code == 204

    logs = client.get("/api/activity-logs", headers=_headers(token)).get_json()
    assert (logs[0]["title"], logs[0]["category"]) == ("Password Changed", "password")

    # The old password no longer works; the new one does.
    old_login = client.post("/api/auth/login", json={"email": _FARM_OWNER["email"], "password": "hunter2222"})
    new_login = client.post(
        "/api/auth/login", json={"email": _FARM_OWNER["email"], "password": "newpassword123"}
    )
    assert old_login.status_code == 401
    assert new_login.status_code == 200


def test_password_change_rejects_the_wrong_current_password(client):
    token = _token(client)

    response = client.patch(
        "/api/users/me/password",
        json={"current_password": "wrongpassword", "new_password": "newpassword123"},
        headers=_headers(token),
    )

    assert response.status_code == 400
    assert response.get_json()["error"] == "incorrect_password"


def test_password_change_rejects_a_too_short_new_password(client):
    token = _token(client)

    response = client.patch(
        "/api/users/me/password",
        json={"current_password": "hunter2222", "new_password": "short"},
        headers=_headers(token),
    )

    assert response.status_code == 400
    assert response.get_json()["error"] == "validation_error"


def test_password_change_requires_a_token(client):
    response = client.patch(
        "/api/users/me/password",
        json={"current_password": "hunter2222", "new_password": "newpassword123"},
    )

    assert response.status_code == 401


# --- notification settings -------------------------------------------------


def test_notification_switch_defaults_on_and_can_be_turned_off(client):
    token = _token(client)

    initial = client.get("/api/settings/notifications", headers=_headers(token)).get_json()
    assert initial["enabled"] is True
    assert initial["topics"]

    client.patch("/api/settings/notifications", json={"enabled": False}, headers=_headers(token))

    assert client.get("/api/settings/notifications", headers=_headers(token)).get_json()["enabled"] is False


def test_notification_topics_depend_on_the_role(client):
    owner = client.get("/api/settings/notifications", headers=_headers(_token(client))).get_json()
    roaster = client.get(
        "/api/settings/notifications", headers=_headers(_token(client, user=_ROASTER))
    ).get_json()

    assert owner["topics"] != roaster["topics"]
