"""Unit tests for the roles_required() decorator in isolation.

Nothing in the app uses this yet (there's no Farm/Tree CRUD to protect), so
this registers a throwaway probe route on the test app fixture to exercise
the decorator directly, ahead of the routes that will actually depend on it.
"""
from flask import Blueprint, jsonify
from flask_jwt_extended import create_access_token

from app.middleware.auth_middleware import roles_required
from app.models import User, UserType


def _register_probe_route(app):
    probe_bp = Blueprint("probe_bp", __name__)

    @probe_bp.route("/api/_probe/farm-owner-only")
    @roles_required(UserType.FARM_OWNER)
    def farm_owner_only():
        return jsonify({"ok": True})

    app.register_blueprint(probe_bp)


def _token_for(db, role):
    # A real account: tokens for users that don't exist (or are suspended)
    # are refused before the role is even checked (middleware/account_status.py).
    user = User(first_name="Probe", last_name="User", email=f"{role}@probe.test", type=role)
    user.set_password("probe-password")
    db.session.add(user)
    db.session.commit()
    return create_access_token(identity=str(user.user_id), additional_claims={"role": role})


def test_allows_a_matching_role(app, client, db):
    _register_probe_route(app)
    token = _token_for(db, UserType.FARM_OWNER)

    response = client.get("/api/_probe/farm-owner-only", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200


def test_rejects_a_non_matching_role(app, client, db):
    _register_probe_route(app)
    token = _token_for(db, UserType.SYSTEM_ADMINISTRATOR)

    response = client.get("/api/_probe/farm-owner-only", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 403


def test_rejects_a_missing_token(app, client):
    _register_probe_route(app)

    response = client.get("/api/_probe/farm-owner-only")

    assert response.status_code == 401
