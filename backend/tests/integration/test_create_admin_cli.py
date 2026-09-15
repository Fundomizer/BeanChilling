"""Integration tests for `flask create-admin` (thesis section 2.4.3): System
Administrator accounts are provisioned via this CLI command rather than the
public /api/auth/register endpoint, so this is the only place that path
gets exercised.
"""
from app.models import User, UserType


def _invoke_create_admin(app, email, password="adminpass1"):
    runner = app.test_cli_runner()
    return runner.invoke(
        args=[
            "create-admin",
            "--first-name", "System",
            "--last-name", "Admin",
            "--email", email,
            "--password", password,
        ],
        input=f"{password}\n",  # confirmation prompt
    )


def test_create_admin_creates_a_system_administrator(app, db):
    result = _invoke_create_admin(app, "admin@samcis.test")

    assert result.exit_code == 0
    user = db.session.query(User).filter_by(email="admin@samcis.test").one()
    assert user.type == UserType.SYSTEM_ADMINISTRATOR
    assert user.is_active is True


def test_created_admin_can_log_in(app, client, db):
    _invoke_create_admin(app, "admin2@samcis.test")

    response = client.post(
        "/api/auth/login", json={"email": "admin2@samcis.test", "password": "adminpass1"},
    )

    assert response.status_code == 200
    assert response.get_json()["user"]["type"] == UserType.SYSTEM_ADMINISTRATOR


def test_create_admin_refuses_a_duplicate_email(app, db):
    _invoke_create_admin(app, "admin3@samcis.test")
    result = _invoke_create_admin(app, "admin3@samcis.test")

    assert "already exists" in result.output
    count = db.session.query(User).filter_by(email="admin3@samcis.test").count()
    assert count == 1
