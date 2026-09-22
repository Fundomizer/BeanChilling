from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError

from app.extensions import db
from app.models import User
from app.schemas.user_schema import ChangePasswordSchema, NotificationSettingsSchema, ProfileUpdateSchema
from app.services.user_service import (
    EmailTakenError,
    IncorrectPasswordError,
    change_password,
    notification_settings,
    set_notifications_enabled,
    update_profile,
)

user_bp = Blueprint("user_bp", __name__)

_profile_update_schema = ProfileUpdateSchema()
_notification_settings_schema = NotificationSettingsSchema()
_change_password_schema = ChangePasswordSchema()


def _current_user() -> User | None:
    return db.session.get(User, int(get_jwt_identity()))


@user_bp.route("/api/users/me", methods=["GET"])
@jwt_required()
def get_me():
    user = _current_user()
    if user is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(user.to_profile_dict())


@user_bp.route("/api/users/me", methods=["PATCH"])
@jwt_required()
def update_me():
    user = _current_user()
    if user is None:
        return jsonify({"error": "not_found"}), 404

    try:
        data = _profile_update_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    try:
        update_profile(user, **data)
    except EmailTakenError:
        return jsonify({"error": "email_already_registered"}), 409

    return jsonify(user.to_profile_dict())


@user_bp.route("/api/users/me/password", methods=["PATCH"])
@jwt_required()
def change_my_password():
    user = _current_user()
    if user is None:
        return jsonify({"error": "not_found"}), 404

    try:
        data = _change_password_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    try:
        change_password(user, **data)
    except IncorrectPasswordError:
        # Not folded into validation_error: this is about the account's real
        # password, not the shape of the request.
        return jsonify({"error": "incorrect_password"}), 400

    return "", 204


@user_bp.route("/api/settings/notifications", methods=["GET"])
@jwt_required()
def get_notification_settings():
    user = _current_user()
    if user is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(notification_settings(user))


@user_bp.route("/api/settings/notifications", methods=["PATCH"])
@jwt_required()
def update_notification_settings():
    user = _current_user()
    if user is None:
        return jsonify({"error": "not_found"}), 404

    try:
        data = _notification_settings_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    return jsonify(set_notifications_enabled(user, data["enabled"]))
