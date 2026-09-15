from flask import Blueprint, jsonify, request
from flask_jwt_extended import (
    create_access_token,
    get_jwt,
    get_jwt_identity,
    jwt_required,
)
from marshmallow import ValidationError

from app.extensions import db
from app.models import User
from app.schemas.auth_schema import LoginSchema, RegisterSchema
from app.services.auth_service import (
    AccountSuspendedError,
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
    authenticate,
    issue_tokens,
    register_user,
)

auth_bp = Blueprint("auth_bp", __name__, url_prefix="/api/auth")

_register_schema = RegisterSchema()
_login_schema = LoginSchema()


@auth_bp.route("/register", methods=["POST"])
def register():
    try:
        data = _register_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    try:
        user = register_user(**data)
    except EmailAlreadyRegisteredError:
        return jsonify({"error": "email_already_registered"}), 409

    return jsonify({"user": user.to_dict(), **issue_tokens(user)}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    try:
        data = _login_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    try:
        user = authenticate(**data)
    except InvalidCredentialsError:
        return jsonify({"error": "invalid_credentials"}), 401
    except AccountSuspendedError:
        return jsonify({"error": "account_suspended"}), 403

    return jsonify({"user": user.to_dict(), **issue_tokens(user)})


@auth_bp.route("/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():
    claims = get_jwt()
    access_token = create_access_token(
        identity=get_jwt_identity(),
        additional_claims={"role": claims.get("role"), "email": claims.get("email")},
    )
    return jsonify({"access_token": access_token})


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user = db.session.get(User, int(get_jwt_identity()))
    if user is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify({"user": user.to_dict()})
