"""Roaster accounts and farm sharing are retired (the paper's update):
roasters browse every farm without an account, and owners no longer share
farms. These tests pin what that means for what is left behind:

- nobody can register or sign in as a coffee roaster, and a roaster session
  from before ends at its next token refresh;
- a farm_user row from when farms were shared grants nothing any more;
- a token still held by an old roaster account cannot change anything.

The farm_user rows are seeded directly, the way existing ones are in the
database.
"""
from tests.legacy_roaster import legacy_roaster_token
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
    # Roasters can no longer register; an existing roaster account is made directly
    if user.get("type") == "coffee_roaster":
        return legacy_roaster_token(user)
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


# --- no roaster accounts -----------------------------------------------------


def test_registering_as_a_coffee_roaster_is_refused_with_its_own_error(client):
    response = client.post("/api/auth/register", json=_ROASTER)

    assert response.status_code == 400
    assert response.get_json()["error"] == "roaster_accounts_removed"
    from app.models import User
    assert User.query.filter_by(email=_ROASTER["email"]).first() is None


def test_an_existing_roaster_account_cannot_sign_in(client):
    legacy_roaster_token(_ROASTER)

    response = client.post("/api/auth/login", json={"email": _ROASTER["email"], "password": _ROASTER["password"]})

    assert response.status_code == 403
    assert response.get_json()["error"] == "roaster_accounts_removed"
    assert "access_token" not in response.get_json()


def test_a_roaster_session_from_before_ends_at_its_next_refresh(client):
    from app.services.auth_service import issue_tokens
    from tests.legacy_roaster import legacy_roaster

    refresh_token = issue_tokens(legacy_roaster(_ROASTER))["refresh_token"]

    response = client.post("/api/auth/refresh", headers=_headers(refresh_token))

    assert response.status_code == 403
    assert response.get_json()["error"] == "roaster_accounts_removed"


# --- old grants give nothing --------------------------------------------------


def test_an_old_grant_no_longer_lists_the_farm_for_its_roaster(client, db):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    granted = _farm(client, owner, name="Shared Farm")
    _grant(db, granted, _ROASTER)

    assert client.get("/api/farms", headers=_headers(roaster)).get_json() == []


def test_an_old_grant_no_longer_opens_the_farm_or_its_trees(client, db):
    owner, roaster, farm = _setup(client, db)
    _tree(client, owner, farm["farm_id"])

    # 404 rather than 403, so the response doesn't confirm the farm exists
    assert client.get(f"/api/farms/{farm['farm_id']}", headers=_headers(roaster)).status_code == 404
    assert client.get(f"/api/farms/{farm['farm_id']}/coffee-trees", headers=_headers(roaster)).status_code == 404


def test_a_roaster_cannot_see_a_farm_that_was_not_shared_with_them(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    private = _farm(client, owner)

    # 404 rather than 403, so the response doesn't confirm the farm exists.
    assert client.get(f"/api/farms/{private['farm_id']}", headers=_headers(roaster)).status_code == 404
    assert client.get(f"/api/farms/{private['farm_id']}/coffee-trees", headers=_headers(roaster)).status_code == 404


def test_old_grants_are_not_shown_to_anyone(client, db):
    owner = _token(client, _OWNER)
    _token(client, _ROASTER)
    _token(client, _OTHER_ROASTER)
    farm = _farm(client, owner)
    _grant(db, farm, _ROASTER, _OTHER_ROASTER)

    as_owner = client.get(f"/api/farms/{farm['farm_id']}", headers=_headers(owner)).get_json()
    as_guest = client.get(f"/api/farms/{farm['farm_id']}").get_json()

    assert "permissions" not in as_owner
    assert "permissions" not in as_guest
    assert as_owner["access"] == "owner"


def test_an_old_grant_adds_nothing_to_a_roasters_dashboard(client, db):
    owner, roaster, farm = _setup(client, db)
    _tree(client, owner, farm["farm_id"])

    dashboard = client.get("/api/dashboard", headers=_headers(roaster)).get_json()
    stats = {stat["id"]: stat["body"]["value"] for stat in dashboard["stats"]}

    assert stats["farms"] == "0"
    assert stats["total-plants"] == "0"
    assert dashboard["quick_actions"] == []


# --- what an old roaster token can not do -----------------------------------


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


def test_an_old_grant_no_longer_shows_the_farms_harvests(client, db):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    shared = _farm(client, owner, name="Shared Farm")
    _grant(db, shared, _ROASTER)
    harvest = _harvest(client, owner, shared["farm_id"], 25)

    listed = client.get("/api/harvests", headers=_headers(roaster)).get_json()
    overview = client.get("/api/harvests/overview", headers=_headers(roaster)).get_json()

    assert listed == []
    assert overview["yields"] == []
    assert client.get(f"/api/harvests/{harvest['harvest_id']}", headers=_headers(roaster)).status_code == 404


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
