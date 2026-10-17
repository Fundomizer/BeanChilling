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