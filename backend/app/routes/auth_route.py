from flask import Blueprint, current_app, jsonify, request
from datetime import datetime, timezone

from flask_jwt_extended import (
    create_access_token,
    decode_token,
    get_jwt,
    get_jwt_identity,
    jwt_required,
)
from marshmallow import ValidationError

from app.extensions import db
from app.models import RevokedToken, User
from app.schemas.auth_schema import LoginSchema, RegisterSchema
from app.services.auth_service import (
    authenticate,
    issue_tokens,
    register_user,
)

from app.exceptions.auth_exceptions import (
    AccountSuspendedError,
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
)

from app.utils.request import client_address

auth_bp = Blueprint("auth_bp", __name__, url_prefix="/api/auth")

_register_schema = RegisterSchema()
_login_schema = LoginSchema()



@auth_bp.route("/register", methods=["POST"])
def register():
    payload = request.get_json(silent=True) or {}
    try:
        data = _register_schema.load(payload)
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

    throttle = current_app.extensions["login_throttle"]
    client = client_address()
    wait = throttle.retry_after(data["email"], client)
    if wait:
        response = jsonify({"error": "too_many_attempts", "retry_after": wait})
        response.headers["Retry-After"] = str(wait)
        return response, 429

    try:
        user = authenticate(**data)
    except InvalidCredentialsError:
        throttle.record_failure(data["email"], client)
        return jsonify({"error": "invalid_credentials"}), 401
    except AccountSuspendedError:
        return jsonify({"error": "account_suspended"}), 403

    throttle.record_success(data["email"])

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


def _revoke(claims: dict) -> None:
    if db.session.get(RevokedToken, claims["jti"]) is None:
        expires = datetime.fromtimestamp(claims["exp"], tz=timezone.utc).replace(tzinfo=None)
        db.session.add(RevokedToken(jti=claims["jti"], expires_at=expires))


@auth_bp.route("/logout", methods=["POST"])
@jwt_required(verify_type=False)
def logout():
    """Ends this session on the server: the token used for the call and the
    other token of the pair, if sent, stop working straight away. Either one
    can authorise the call, so a phone whose access token has already expired
    (they last an hour) can still end its 30-day refresh token."""
    claims = get_jwt()
    _revoke(claims)
    body = request.get_json(silent=True) or {}
    for other in (body.get("refresh_token"), body.get("access_token")):
        if not other:
            continue
        try:
            other_claims = decode_token(other)
        except Exception:  # expired or invalid: nothing left to end
            continue
        # Only the caller's own tokens can be ended this way
        if other_claims["sub"] == claims["sub"]:
            _revoke(other_claims)
    db.session.commit()
    return "", 204


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user = db.session.get(User, int(get_jwt_identity()))
    if user is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify({"user": user.to_dict()})
