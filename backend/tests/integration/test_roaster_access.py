"""Integration tests for roaster access (thesis Objective 4 / section 2.4.4): a
farm owner names coffee roasters in the farm form's Permissions field, which
grants them read-only access to that farm's map and tree profiles through the
farm_user junction table.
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

_OTHER_ROASTER = {**_ROASTER, "first_name": "Other", "email": "other.roaster@samcis.test"}


def _token(client, user):
    return client.post("/api/auth/register", json=user).get_json()["access_token"]


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def _farm(client, owner_token, **body):
    response = client.post("/api/farms", json={"name": "Highland Farm", **body}, headers=_headers(owner_token))
    assert response.status_code == 201, response.get_json()
    return response.get_json()


def _tree(client, owner_token, farm_id):
    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees",
        json={"name": "Arabica 1", "type": "arabica", "date_planted": "2025-01-01", "lat": 16.4, "lng": 120.6},
        headers=_headers(owner_token),
    )
    assert response.status_code == 201
    return response.get_json()


def _setup(client, permissions):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner, permissions=permissions)
    return owner, roaster, farm


# --- what a granted roaster can see ----------------------------------------


def test_a_roaster_sees_farms_they_were_granted_and_not_others(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    granted = _farm(client, owner, name="Shared Farm", permissions=[_ROASTER["email"]])
    _farm(client, owner, name="Private Farm")

    farms = client.get("/api/farms", headers=_headers(roaster)).get_json()

    assert [farm["name"] for farm in farms] == ["Shared Farm"]
    assert farms[0]["farm_id"] == granted["farm_id"]
    assert farms[0]["access"] == "viewer"


def test_a_roaster_can_open_a_granted_farm_and_list_its_trees(client):
    owner, roaster, farm = _setup(client, [_ROASTER["email"]])
    tree = _tree(client, owner, farm["farm_id"])

    assert client.get(f"/api/farms/{farm['farm_id']}", headers=_headers(roaster)).status_code == 200
    trees = client.get(f"/api/farms/{farm['farm_id']}/coffee-trees", headers=_headers(roaster)).get_json()

    assert [t["id"] for t in trees] == [tree["id"]]


def test_a_roaster_cannot_see_a_farm_that_was_not_shared_with_them(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    private = _farm(client, owner)

    # 404 rather than 403, so the response doesn't confirm the farm exists.
    assert client.get(f"/api/farms/{private['farm_id']}", headers=_headers(roaster)).status_code == 404
    assert client.get(f"/api/farms/{private['farm_id']}/coffee-trees", headers=_headers(roaster)).status_code == 404


def test_a_roaster_does_not_learn_who_else_has_access(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    _token(client, _OTHER_ROASTER)
    farm = _farm(client, owner, permissions=[_ROASTER["email"], _OTHER_ROASTER["email"]])

    as_roaster = client.get(f"/api/farms/{farm['farm_id']}", headers=_headers(roaster)).get_json()
    as_owner = client.get(f"/api/farms/{farm['farm_id']}", headers=_headers(owner)).get_json()

    assert as_roaster["permissions"] == []
    assert as_owner["permissions"] == sorted([_OTHER_ROASTER["email"], _ROASTER["email"]])
    assert as_owner["access"] == "owner"


def test_the_roaster_dashboard_summarizes_the_farms_they_can_see(client):
    owner, roaster, farm = _setup(client, [_ROASTER["email"]])
    _tree(client, owner, farm["farm_id"])
    _farm(client, owner, name="Private Farm")

    dashboard = client.get("/api/dashboard", headers=_headers(roaster)).get_json()
    stats = {stat["id"]: stat["body"]["value"] for stat in dashboard["stats"]}

    assert stats["farms"] == "1"
    assert stats["total-plants"] == "1"
    assert dashboard["quick_actions"] == []


# --- what a roaster can not do ---------------------------------------------


def _harvest(client, owner_token, farm_id, quantity=25):
    response = client.post(
        "/api/harvests",
        json={
            "farm_id": farm_id,
            "harvest_date": "2026-09-15",
            "quantity": quantity,
            "unit": "kg",
            "quality_grade": "Grade A",
            "harvest_method": "Hand-picked",
        },
        headers=_headers(owner_token),
    )
    assert response.status_code == 201
    return response.get_json()


def test_a_roaster_sees_harvests_only_on_farms_shared_with_them(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    shared = _farm(client, owner, name="Shared Farm", permissions=[_ROASTER["email"]])
    private = _farm(client, owner, name="Private Farm")
    visible = _harvest(client, owner, shared["farm_id"], 25)
    hidden = _harvest(client, owner, private["farm_id"], 99)

    listed = client.get("/api/harvests", headers=_headers(roaster)).get_json()
    overview = client.get("/api/harvests/overview", headers=_headers(roaster)).get_json()

    assert [h["harvest_id"] for h in listed] == [visible["harvest_id"]]
    assert [row["farm_name"] for row in overview["yields"]] == ["Shared Farm"]
    assert client.get(f"/api/harvests/{visible['harvest_id']}", headers=_headers(roaster)).status_code == 200
    assert client.get(f"/api/harvests/{hidden['harvest_id']}", headers=_headers(roaster)).status_code == 404


def test_a_granted_roaster_cannot_change_the_farm_or_its_records(client):
    owner, roaster, farm = _setup(client, [_ROASTER["email"]])
    farm_id = farm["farm_id"]
    harvest = _harvest(client, owner, farm_id)

    # Farm edit/delete, tree creation and harvest logging are role-gated to farm owners...
    assert client.patch(f"/api/farms/{farm_id}", json={"name": "Mine now"}, headers=_headers(roaster)).status_code == 403
    assert client.delete(f"/api/farms/{farm_id}", headers=_headers(roaster)).status_code == 403
    tree = {"name": "T", "type": "arabica", "date_planted": "2025-01-01", "lat": 1, "lng": 1}
    assert client.post(f"/api/farms/{farm_id}/coffee-trees", json=tree, headers=_headers(roaster)).status_code == 403
    assert client.post("/api/harvests", json={"farm_id": farm_id}, headers=_headers(roaster)).status_code == 403
    assert client.patch(f"/api/harvests/{harvest['harvest_id']}", json={"quantity": 1}, headers=_headers(roaster)).status_code == 403

    unchanged = client.get(f"/api/farms/{farm_id}", headers=_headers(owner)).get_json()
    assert unchanged["name"] == "Highland Farm"


def test_a_farm_owner_cannot_edit_another_owners_farm_even_by_role(client):
    _, _, farm = _setup(client, [])
    other_owner = _token(client, {**_OWNER, "email": "someone.else@samcis.test"})

    assert client.patch(f"/api/farms/{farm['farm_id']}", json={"name": "x"}, headers=_headers(other_owner)).status_code == 404


# --- how the owner grants and revokes --------------------------------------


def test_the_owner_can_add_and_remove_roasters_by_editing_the_farm(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner)
    url = f"/api/farms/{farm['farm_id']}"
    assert client.get(url, headers=_headers(roaster)).status_code == 404

    client.patch(url, json={"permissions": [_ROASTER["email"]]}, headers=_headers(owner))
    assert client.get(url, headers=_headers(roaster)).status_code == 200

    revoked = client.patch(url, json={"permissions": []}, headers=_headers(owner))
    assert revoked.get_json()["permissions"] == []
    assert client.get(url, headers=_headers(roaster)).status_code == 404


def test_an_edit_that_does_not_mention_permissions_keeps_the_existing_grants(client):
    owner, roaster, farm = _setup(client, [_ROASTER["email"]])
    url = f"/api/farms/{farm['farm_id']}"

    client.patch(url, json={"name": "Renamed"}, headers=_headers(owner))

    assert client.get(url, headers=_headers(roaster)).status_code == 200


def test_granting_the_same_roaster_twice_or_in_another_case_makes_one_grant(client, db):
    from app.models import FarmUser

    _, _, farm = _setup(client, [_ROASTER["email"], _ROASTER["email"].upper(), f" {_ROASTER['email']} "])

    assert FarmUser.query.filter_by(farm_id=farm["farm_id"]).count() == 1


def test_permissions_must_be_existing_coffee_roaster_accounts(client):
    owner = _token(client, _OWNER)
    _token(client, {**_OWNER, "email": "another.owner@samcis.test"})

    response = client.post(
        "/api/farms",
        json={"name": "Typo Farm", "permissions": ["nobody@samcis.test", "another.owner@samcis.test"]},
        headers=_headers(owner),
    )

    assert response.status_code == 400
    messages = response.get_json()["details"]["permissions"]
    assert len(messages) == 2 and "nobody@samcis.test" in messages[0]
    # Nothing was half-created.
    assert client.get("/api/farms", headers=_headers(owner)).get_json() == []


def test_a_bad_email_on_edit_changes_nothing(client):
    owner, roaster, farm = _setup(client, [_ROASTER["email"]])
    url = f"/api/farms/{farm['farm_id']}"

    response = client.patch(url, json={"name": "New name", "permissions": ["nobody@samcis.test"]}, headers=_headers(owner))

    assert response.status_code == 400
    after = client.get(url, headers=_headers(owner)).get_json()
    assert after["name"] == "Highland Farm"
    assert after["permissions"] == [_ROASTER["email"]]


def test_a_suspended_roaster_cannot_be_granted_access(client, db):
    from app.models import User

    owner = _token(client, _OWNER)
    _token(client, _ROASTER)
    User.query.filter_by(email=_ROASTER["email"]).one().is_active = False
    db.session.commit()

    response = client.post("/api/farms", json={"name": "F", "permissions": [_ROASTER["email"]]}, headers=_headers(owner))

    assert response.status_code == 400


def test_granting_and_revoking_are_logged_for_the_owner(client):
    owner = _token(client, _OWNER)
    _token(client, _ROASTER)
    farm = _farm(client, owner, permissions=[_ROASTER["email"]])
    client.patch(f"/api/farms/{farm['farm_id']}", json={"permissions": []}, headers=_headers(owner))

    titles = [log["title"] for log in client.get("/api/activity-logs", headers=_headers(owner)).get_json()]

    assert titles[:4] == [
        "Farm access removed - Highland Farm",
        "Farm info updated - Highland Farm",
        "Farm access granted - Highland Farm",
        "Farm added - Highland Farm",
    ]


def test_deleting_a_farm_removes_its_grants(client, db):
    from app.models import FarmUser

    owner, roaster, farm = _setup(client, [_ROASTER["email"]])

    assert client.delete(f"/api/farms/{farm['farm_id']}", headers=_headers(owner)).status_code == 204

    assert FarmUser.query.count() == 0
    assert client.get("/api/farms", headers=_headers(roaster)).get_json() == []
