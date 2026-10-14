from flask import Blueprint, current_app, jsonify, request
from marshmallow import ValidationError

from app.exceptions.auth_exceptions import AccountSuspendedError, InvalidCredentialsError
from app.schemas.auth_schema import LoginSchema
from app.services.admin_services.auth_admin_service import auth_adm
from app.services.auth_service import issue_tokens
from app.utils.request import client_address

admin_auth_bp = Blueprint("admin_auth_bp", __name__,
                          url_prefix="/api/admin/auth")

_login_schema = LoginSchema()


@admin_auth_bp.route("/login", methods=["POST"])
def login():
    try:
        data = _login_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    throttle = current_app.extensions["login_throttle"]
    client = client_address()
    wait = throttle.retry_after(data["email"], client)
    if wait:
        response = jsonify({"error": "too_many_attempts", "retry_after": wait})
        response.headers["Retry-After"] = str(wait)
        return response, 429

    try:
        user = auth_adm(**data)
    except InvalidCredentialsError:
        throttle.record_failure(data["email"], client)
        return jsonify({"error": "invalid_credentials"}), 401
    except AccountSuspendedError:
        return jsonify({"error": "account_suspended"}), 403

    throttle.record_success(data["email"])
    return jsonify({"user": {
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email
    }, **issue_tokens(user)})


@admin_auth_bp.route("/logout", methods=["POST"])
def logout():
    # TODO implement this later on
    pass


@admin_auth_bp.route("/ping", methods=["GET"])
def ping():
    return jsonify({"msg": "admin auth routes are registered"})
