"""GET /api/coffee-trees/<id> -- what the QR-scan flow calls (thesis 3.1: scanning
a tree's QR code retrieves its profile). The code only encodes the tree's id
(`TREE-<id>`), not its farm, so this looks a tree up directly rather than through
a farm's own coffee-trees route.
"""
from tests.legacy_roaster import legacy_roaster_token
_OWNER = {"first_name": "Robe", "last_name": "Abadecio", "email": "robe@samcis.test", "password": "hunter2222", "type": "farm_owner"}
_ROASTER = {"first_name": "Aisley", "last_name": "Ragel", "email": "aisley@samcis.test", "password": "hunter2222", "type": "coffee_roaster"}


def _token(client, user):
    # Roasters can no longer register; an existing roaster account is made directly
    if user.get("type") == "coffee_roaster":
        return legacy_roaster_token(user)
    return client.post("/api/auth/register", json=user).get_json()["access_token"]


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def _farm(client, token, **body):
    return client.post("/api/farms", json={"name": "Highland Farm", **body}, headers=_headers(token)).get_json()


def _tree(client, token, farm_id):
    body = {"name": "Arabica 1", "type": "arabica", "date_planted": "2025-01-01", "lat": 16.4, "lng": 120.6}
    return client.post(f"/api/farms/{farm_id}/coffee-trees", json=body, headers=_headers(token)).get_json()


def test_the_owner_can_look_up_their_own_tree_by_id(client):
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)
    tree = _tree(client, owner, farm["farm_id"])

    response = client.get(f"/api/coffee-trees/{tree['id']}", headers=_headers(owner))

    assert response.status_code == 200
    body = response.get_json()
    assert body["id"] == tree["id"]
    assert body["qrCode"] == f"TREE-{tree['id']}"
    assert body["farm"] == "Highland Farm"


def test_an_old_grant_no_longer_lets_a_roaster_look_up_the_tree(client, db):
    from app.models import FarmUser, User

    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner)
    roaster_id = User.query.filter_by(email=_ROASTER["email"]).one().user_id
    db.session.add(FarmUser(farm_id=farm["farm_id"], user_id=roaster_id, permissions=FarmUser.VIEW))
    db.session.commit()
    tree = _tree(client, owner, farm["farm_id"])

    # Signed in as an old roaster account the grant counts for nothing; the
    # tree is open to anyone without signing in (see the guest tests below)
    response = client.get(f"/api/coffee-trees/{tree['id']}", headers=_headers(roaster))

    assert response.status_code == 404


def test_a_roaster_without_access_gets_not_found_not_forbidden(client):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner)  # not shared
    tree = _tree(client, owner, farm["farm_id"])

    response = client.get(f"/api/coffee-trees/{tree['id']}", headers=_headers(roaster))

    assert response.status_code == 404  # never confirms the tree exists to someone who can't see it


def test_a_stranger_farm_owner_gets_not_found(client):
    owner = _token(client, _OWNER)
    other_owner = _token(client, {**_OWNER, "email": "someone.else@samcis.test"})
    farm = _farm(client, owner)
    tree = _tree(client, owner, farm["farm_id"])

    response = client.get(f"/api/coffee-trees/{tree['id']}", headers=_headers(other_owner))

    assert response.status_code == 404


def test_scanning_a_qr_code_for_a_tree_that_was_deleted_along_with_its_farm(client):
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)
    tree = _tree(client, owner, farm["farm_id"])
    client.delete(f"/api/farms/{farm['farm_id']}", headers=_headers(owner))

    response = client.get(f"/api/coffee-trees/{tree['id']}", headers=_headers(owner))

    assert response.status_code == 404


def test_an_unknown_tree_id_is_not_found(client):
    owner = _token(client, _OWNER)

    assert client.get("/api/coffee-trees/9999", headers=_headers(owner)).status_code == 404


def test_a_guest_can_look_up_a_tree_by_qr(client):
    # Thesis Table 8: a roaster scans a tree's QR code without an account.
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)
    tree = _tree(client, owner, farm["farm_id"])

    response = client.get(f"/api/coffee-trees/{tree['id']}")

    assert response.status_code == 200
    body = response.get_json()
    assert body["id"] == tree["id"]


def test_a_guest_gets_not_found_for_an_unknown_tree(client):
    assert client.get("/api/coffee-trees/9999").status_code == 404
