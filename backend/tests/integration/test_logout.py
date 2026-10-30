"""Signing out ends the session on the server too: the tokens the phone held
stop working, even if someone copied them."""
_OWNER = {
    "first_name": "Maria",
    "last_name": "Santos",
    "email": "maria@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}


def _auth(client):
    return client.post("/api/auth/register", json=_OWNER).get_json()


def test_after_logout_the_access_and_refresh_tokens_are_refused(client):
    tokens = _auth(client)
    access = {"Authorization": f"Bearer {tokens['access_token']}"}
    refresh = {"Authorization": f"Bearer {tokens['refresh_token']}"}
    assert client.get("/api/harvests", headers=access).status_code == 200

    response = client.post("/api/auth/logout", json={"refresh_token": tokens["refresh_token"]}, headers=access)

    assert response.status_code == 204
    after = client.get("/api/harvests", headers=access)
    assert after.status_code == 401
    assert after.get_json()["error"] == "signed_out"
    assert client.get("/api/users/me", headers=access).status_code == 401
    assert client.post("/api/auth/refresh", headers=refresh).status_code == 401


def test_logout_ends_only_that_session(client):
    first = _auth(client)
    second = client.post("/api/auth/login", json={"email": _OWNER["email"], "password": _OWNER["password"]}).get_json()

    client.post("/api/auth/logout", headers={"Authorization": f"Bearer {first['access_token']}"})

    assert client.get("/api/harvests", headers={"Authorization": f"Bearer {second['access_token']}"}).status_code == 200


def test_someone_elses_refresh_token_is_not_ended(client):
    mine = _auth(client)
    other = client.post("/api/auth/register", json={**_OWNER, "email": "rita@samcis.test"}).get_json()

    client.post(
        "/api/auth/logout",
        json={"refresh_token": other["refresh_token"]},
        headers={"Authorization": f"Bearer {mine['access_token']}"},
    )

    assert client.post("/api/auth/refresh", headers={"Authorization": f"Bearer {other['refresh_token']}"}).status_code == 200


def test_logout_needs_a_token_and_a_guest_can_still_browse(client):
    assert client.post("/api/auth/logout").status_code == 401
    assert client.get("/api/farms").status_code == 200


def test_a_phone_can_sign_out_with_its_refresh_token(client):
    # What the app sends: the refresh token authorises the call, so it works
    # even after the hour-long access token has expired.
    tokens = _auth(client)
    access = {"Authorization": f"Bearer {tokens['access_token']}"}
    refresh = {"Authorization": f"Bearer {tokens['refresh_token']}"}

    response = client.post("/api/auth/logout", json={"access_token": tokens["access_token"]}, headers=refresh)

    assert response.status_code == 204
    assert client.get("/api/harvests", headers=access).status_code == 401
    assert client.post("/api/auth/refresh", headers=refresh).status_code == 401
