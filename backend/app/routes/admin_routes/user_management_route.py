# wherever your service file is
from app.services.admin_services.user_management_services import update_user
from app.schemas.user_schema import UpdateUserSchema
from app.exceptions.user_exceptions import UserNotFoundError
from app.exceptions.user_exceptions import CannotSuspendAdminError, UserNotFoundError
from app.services.admin_services.user_management_services import suspend_user, unsuspend_user
from flask import Blueprint, jsonify, request
from app.services.admin_services.user_management_services import get_users
from app.middleware.admin_guard import require_admin
from flask import Blueprint, jsonify, request
from marshmallow import ValidationError
from app.exceptions.auth_exceptions import EmailAlreadyRegisteredError
from app.schemas.auth_schema import RegisterSchema
from app.services.admin_services.user_management_services import create_user

admin_users_bp = Blueprint("admin_users_bp", __name__,
                           url_prefix="/api/admin/management")
admin_users_bp.before_request(require_admin)
_create_user_schema = RegisterSchema()


@admin_users_bp.get("/users")
def list_users():
    return ({"users": get_users()})


@admin_users_bp.post("/create_user")
def create_user_route():
    try:
        data = _create_user_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    try:
        user = create_user(**data)
    except EmailAlreadyRegisteredError:
        return jsonify({"error": "email_already_registered"}), 409

    return jsonify({"user": user}), 201


@admin_users_bp.post("/ban/<int:user_id>")
def ban_user(user_id: int):
    body = request.get_json(silent=True) or {}
    reason = body.get("reason")  # optional, e.g. "Repeated failed logins"

    if reason is not None and not isinstance(reason, str):
        return jsonify({"error": "validation_error", "details": {"reason": ["Must be a string."]}}), 400

    try:
        user = suspend_user(user_id, reason.strip()
                            or None if reason else None)
    except UserNotFoundError:
        return jsonify({"error": "user_not_found"}), 404
    except CannotSuspendAdminError:
        return jsonify({"error": "cannot_suspend_admin"}), 403

    return jsonify({"user": user})


@admin_users_bp.post("/unban/<int:user_id>")
def unban_user(user_id: int):
    try:
        user = unsuspend_user(user_id)
    except UserNotFoundError:
        return jsonify({"error": "user_not_found"}), 404

    return jsonify({"user": user})


_update_user_schema = UpdateUserSchema()


@admin_users_bp.patch("/users/<int:user_id>")
def update_user_route(user_id: int):
    try:
        data = _update_user_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    if not data:
        return jsonify({
            "error": "validation_error",
            "details": {"body": ["Provide at least one field to update."]},
        }), 400

    try:
        user = update_user(user_id, **data)
    except UserNotFoundError:
        return jsonify({"error": "user_not_found"}), 404
    except EmailAlreadyRegisteredError:
        return jsonify({"error": "email_already_registered"}), 409

    return jsonify({"user": user})
