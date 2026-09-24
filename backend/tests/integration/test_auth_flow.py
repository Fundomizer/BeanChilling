"""Integration tests for the end-to-end auth flow (thesis section 2.5.2):
register -> login -> /me -> refresh, plus the account-suspension and
activity-logging behavior layered on top of it. Each test goes through the
real Flask routes over the test client, not the service functions directly
-- this is what proves routing, schema validation and business logic are
actually wired together correctly, not just individually correct.
"""
from app.models import ActivityLog, User

_VALID_REGISTRATION = {
    "first_name": "Robe",
    "last_name": "Abadecio",
    "email": "robe@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}


def _register(client, **overrides):
    payload = {**_VALID_REGISTRATION, **overrides}
    return client.post("/api/auth/register", json=payload)


def _login(client, email=_VALID_REGISTRATION["email"], password=_VALID_REGISTRATION["password"]):
    return client.post("/api/auth/login", json={"email": email, "password": password})


# --- register -----------------------------------------------------------

def test_register_returns_the_created_user_and_tokens(client):
    response = _register(client)

    assert response.status_code == 201
    body = response.get_json()
    assert body["user"]["email"] == _VALID_REGISTRATION["email"]
    assert body["user"]["type"] == "farm_owner"
    assert body["user"]["is_active"] is True
    assert "access_token" in body
    assert "refresh_token" in body


def test_register_rejects_a_duplicate_email(client):
    _register(client)
    response = _register(client)

    assert response.status_code == 409
    assert response.get_json()["error"] == "email_already_registered"


def test_register_rejects_a_malformed_payload(client):
    response = _register(client, password="short")

    assert response.status_code == 400
    assert response.get_json()["error"] == "validation_error"


def test_register_writes_a_signup_activity_log_entry(client, db):
    _register(client)

    logs = db.session.query(ActivityLog).all()
    assert len(logs) == 1
    assert logs[0].title == "Farmer Signup Successful"


# --- login ----------------------------------------------------------------

def test_login_with_correct_credentials_succeeds(client):
    _register(client)
    response = _login(client)

    assert response.status_code == 200
    assert "access_token" in response.get_json()


def test_login_with_wrong_password_fails(client):
    _register(client)
    response = _login(client, password="wrong-password")

    assert response.status_code == 401
    assert response.get_json()["error"] == "invalid_credentials"


def test_login_with_unknown_email_fails(client):
    response = _login(client, email="nobody@samcis.test")

    assert response.status_code == 401
    assert response.get_json()["error"] == "invalid_credentials"


def test_login_appends_a_second_activity_log_entry(client, db):
    _register(client)
    _login(client)

    titles = [log.title for log in db.session.query(ActivityLog).order_by(ActivityLog.log_id).all()]
    assert titles == ["Farmer Signup Successful", "User Logged In"]


# --- account suspension ----------------------------------------------------

def test_suspended_account_cannot_login(client, db):
    _register(client)
    user = db.session.query(User).filter_by(email=_VALID_REGISTRATION["email"]).one()
    user.is_active = False
    db.session.commit()

    response = _login(client)

    assert response.status_code == 403
    assert response.get_json()["error"] == "account_suspended"


def test_wrong_password_on_a_suspended_account_still_reads_as_invalid_credentials(client, db):
    """A brute-forcer probing a suspended account's password should not be
    able to tell suspension apart from a wrong guess."""
    _register(client)
    user = db.session.query(User).filter_by(email=_VALID_REGISTRATION["email"]).one()
    user.is_active = False
    db.session.commit()

    response = _login(client, password="wrong-password")

    assert response.status_code == 401
    assert response.get_json()["error"] == "invalid_credentials"


# --- /me --------------------------------------------------------------------

def test_me_requires_a_token(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_me_returns_the_signed_in_user(client):
    register_response = _register(client)
    access_token = register_response.get_json()["access_token"]

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {access_token}"})

    assert response.status_code == 200
    assert response.get_json()["user"]["email"] == _VALID_REGISTRATION["email"]


def test_me_rejects_a_refresh_token(client):
    register_response = _register(client)
    refresh_token = register_response.get_json()["refresh_token"]

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {refresh_token}"})

    assert response.status_code == 422


# --- /refresh ---------------------------------------------------------------

def test_refresh_issues_a_new_access_token(client):
    register_response = _register(client)
    refresh_token = register_response.get_json()["refresh_token"]

    response = client.post("/api/auth/refresh", headers={"Authorization": f"Bearer {refresh_token}"})

    assert response.status_code == 200
    assert "access_token" in response.get_json()


def test_refresh_rejects_an_access_token(client):
    """The exact bug this project shipped once already: a custom JWT claim
    named "type" collided with flask-jwt-extended's own access/refresh
    marker. This is here so it can never silently regress."""
    register_response = _register(client)
    access_token = register_response.get_json()["access_token"]

    response = client.post("/api/auth/refresh", headers={"Authorization": f"Bearer {access_token}"})

    assert response.status_code == 422


def test_repeated_wrong_passwords_are_slowed_down(client):
    from app.services.login_throttle import MAX_FAILURES_PER_EMAIL

    client.post("/api/auth/register", json=_VALID_REGISTRATION)
    wrong = {"email": _VALID_REGISTRATION["email"], "password": "not-the-password"}
    for _ in range(MAX_FAILURES_PER_EMAIL):
        assert client.post("/api/auth/login", json=wrong).status_code == 401

    blocked = client.post("/api/auth/login", json={**wrong, "password": _VALID_REGISTRATION["password"]})

    assert blocked.status_code == 429
    assert blocked.get_json()["error"] == "too_many_attempts"
    assert int(blocked.headers["Retry-After"]) > 0
