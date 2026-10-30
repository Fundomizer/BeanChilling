"""Delete account and data: the account, its farms, trees and harvests go, and
the phone is signed out."""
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


def _farm_with_tree(client, headers):
    farm = client.post("/api/farms", json={"name": "SAMCIS Coffee Plantation"}, headers=headers).get_json()
    client.post(
        f"/api/farms/{farm['farm_id']}/coffee-trees",
        json={"name": "T", "type": "arabica", "date_planted": "2025-01-01", "lat": 16.4, "lng": 120.6},
        headers=headers,
    )
    return farm


def test_wrong_password_deletes_nothing(client):
    headers = _owner(client)
    _farm_with_tree(client, headers)

    response = client.delete("/api/users/me", json={"password": "nope-nope-1"}, headers=headers)

    assert response.status_code == 400
    assert response.get_json()["error"] == "incorrect_password"
    assert client.get("/api/users/me", headers=headers).status_code == 200


def test_the_password_is_required(client):
    headers = _owner(client)

    assert client.delete("/api/users/me", json={}, headers=headers).status_code == 400


def test_deleting_removes_the_account_its_farms_and_trees(client):
    headers = _owner(client)
    farm = _farm_with_tree(client, headers)

    response = client.delete("/api/users/me", json={"password": _OWNER["password"]}, headers=headers)

    assert response.status_code == 204
    # The farm is public to guests; it must be gone
    assert client.get(f"/api/farms/{farm['farm_id']}/coffee-trees").status_code in (401, 404)
    from app.models import CoffeeTree, Farm, User

    assert User.query.filter_by(email=_OWNER["email"]).count() == 0
    assert Farm.query.count() == 0
    assert CoffeeTree.query.count() == 0


def test_the_token_used_stops_working_and_the_email_can_register_again(client):
    headers = _owner(client)
    client.delete("/api/users/me", json={"password": _OWNER["password"]}, headers=headers)

    assert client.get("/api/harvests", headers=headers).status_code == 401
    assert client.post("/api/auth/login", json={"email": _OWNER["email"], "password": _OWNER["password"]}).status_code == 401
    assert client.post("/api/auth/register", json=_OWNER).status_code == 201


def test_other_users_data_is_untouched(client):
    headers = _owner(client)
    other = {**_OWNER, "email": "other@samcis.test"}
    other_token = client.post("/api/auth/register", json=other).get_json()["access_token"]
    other_headers = {"Authorization": f"Bearer {other_token}"}
    _farm_with_tree(client, other_headers)

    client.delete("/api/users/me", json={"password": _OWNER["password"]}, headers=headers)

    assert len(client.get("/api/farms", headers=other_headers).get_json()) == 1
