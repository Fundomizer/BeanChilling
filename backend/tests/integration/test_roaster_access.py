"""Integration tests for roaster access (thesis Objective 4 / section 2.4.4): a
farm_user row gives a coffee roaster read-only access to that farm's map and
tree profiles.

The farm form's Permissions field no longer creates or removes these rows (the
roaster role was taken out of sign up and the farm form), so the tests seed
them directly. What a roaster with an existing grant can see is still served.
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


def _grant(db, farm, *users):
    """Gives roasters read-only access the way existing farm_user rows do; the
    farm form no longer grants it."""
    from app.models import FarmUser, User

    for user in users:
        user_id = User.query.filter_by(email=user["email"]).one().user_id
        db.session.add(FarmUser(farm_id=farm["farm_id"], user_id=user_id, permissions=FarmUser.VIEW))
    db.session.commit()


def _setup(client, db, granted=True):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner)
    if granted:
        _grant(db, farm, _ROASTER)
    return owner, roaster, farm


# --- what a granted roaster can see ----------------------------------------


def test_a_roaster_sees_farms_they_were_granted_and_not_others(client, db):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    granted = _farm(client, owner, name="Shared Farm")
    _grant(db, granted, _ROASTER)
    _farm(client, owner, name="Private Farm")

    farms = client.get("/api/farms", headers=_headers(roaster)).get_json()

    assert [farm["name"] for farm in farms] == ["Shared Farm"]
    assert farms[0]["farm_id"] == granted["farm_id"]
    assert farms[0]["access"] == "viewer"


def test_a_roaster_can_open_a_granted_farm_and_list_its_trees(client, db):
    owner, roaster, farm = _setup(client, db)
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


def test_a_roaster_does_not_learn_who_else_has_access(client, db):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    _token(client, _OTHER_ROASTER)
    farm = _farm(client, owner)
    _grant(db, farm, _ROASTER, _OTHER_ROASTER)

    as_roaster = client.get(f"/api/farms/{farm['farm_id']}", headers=_headers(roaster)).get_json()
    as_owner = client.get(f"/api/farms/{farm['farm_id']}", headers=_headers(owner)).get_json()

    assert as_roaster["permissions"] == []
    assert as_owner["permissions"] == sorted([_OTHER_ROASTER["email"], _ROASTER["email"]])
    assert as_owner["access"] == "owner"


def test_the_roaster_dashboard_summarizes_the_farms_they_can_see(client, db):
    owner, roaster, farm = _setup(client, db)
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


def test_a_roaster_sees_harvests_only_on_farms_shared_with_them(client, db):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    shared = _farm(client, owner, name="Shared Farm")
    _grant(db, shared, _ROASTER)
    private = _farm(client, owner, name="Private Farm")
    visible = _harvest(client, owner, shared["farm_id"], 25)
    hidden = _harvest(client, owner, private["farm_id"], 99)

    listed = client.get("/api/harvests", headers=_headers(roaster)).get_json()
    overview = client.get("/api/harvests/overview", headers=_headers(roaster)).get_json()

    assert [h["harvest_id"] for h in listed] == [visible["harvest_id"]]
    assert [row["farm_name"] for row in overview["yields"]] == ["Shared Farm"]
    assert client.get(f"/api/harvests/{visible['harvest_id']}", headers=_headers(roaster)).status_code == 200
    assert client.get(f"/api/harvests/{hidden['harvest_id']}", headers=_headers(roaster)).status_code == 404


def test_a_granted_roaster_cannot_change_the_farm_or_its_records(client, db):
    owner, roaster, farm = _setup(client, db)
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


def test_a_farm_owner_cannot_edit_another_owners_farm_even_by_role(client, db):
    _, _, farm = _setup(client, db, granted=False)
    other_owner = _token(client, {**_OWNER, "email": "someone.else@samcis.test"})

    assert client.patch(f"/api/farms/{farm['farm_id']}", json={"name": "x"}, headers=_headers(other_owner)).status_code == 404


# --- grants and farm deletion ---------------------------------------------


def test_deleting_a_farm_removes_its_grants(client, db):
    from app.models import FarmUser

    owner, roaster, farm = _setup(client, db)

    assert client.delete(f"/api/farms/{farm['farm_id']}", headers=_headers(owner)).status_code == 204

    assert FarmUser.query.count() == 0
    assert client.get("/api/farms", headers=_headers(roaster)).get_json() == []
