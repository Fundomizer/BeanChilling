from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError

from app.middleware.auth_middleware import roles_required
from app.models import UserType
from app.schemas.farm_schema import FarmWriteSchema
from app.services.farm_service import (
    create_farm,
    delete_farm,
    get_any_farm,
    get_farm_for_user,
    get_owned_farm,
    list_all_farms,
    list_farms_for_user,
    update_farm,
    get_farm_details,
    UnknownRoasterError,
)

farm_bp = Blueprint("farm_bp", __name__, url_prefix="/api/farms")

_farm_write_schema = FarmWriteSchema()


def _unknown_roasters(err: UnknownRoasterError):
    messages = [
        f"No coffee roaster account for {email}." for email in err.emails]
    return jsonify({"error": "validation_error", "details": {"permissions": messages}}), 400


@farm_bp.route("", methods=["POST"])
@roles_required(UserType.FARM_OWNER)
def create():
    try:
        data = _farm_write_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    owner_id = int(get_jwt_identity())
    try:
        farm = create_farm(owner_id=owner_id, **data)
    except UnknownRoasterError as err:
        return _unknown_roasters(err)
    return jsonify(farm.to_dict(viewer_id=owner_id)), 201


# Signing in is optional for reading farms: someone without an account can
# browse every farm read-only (to_guest_dict leaves out who owns it and who it
# is shared with). Signed-in users still see only their own and shared farms.
@farm_bp.route("", methods=["GET"])
@jwt_required(optional=True)
def list_farms():
    identity = get_jwt_identity()
    if identity is None:
        return jsonify([farm.to_guest_dict() for farm in list_all_farms()])

    user_id = int(identity)
    return jsonify([farm.to_dict(viewer_id=user_id) for farm in list_farms_for_user(user_id)])


@farm_bp.route("/<int:farm_id>", methods=["GET"])
@jwt_required(optional=True)
def get_farm(farm_id):
    identity = get_jwt_identity()
    if identity is None:
        farm = get_any_farm(farm_id)
        if farm is None:
            return jsonify({"error": "not_found"}), 404
        return jsonify(farm.to_guest_dict())

    user_id = int(identity)
    farm = get_farm_for_user(farm_id, user_id)
    if farm is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(farm.to_dict(viewer_id=user_id))


@farm_bp.route("/info/<int:farm_id>", methods=["GET"])
@jwt_required(optional=True)
def get_farm_info(farm_id):
    farm = get_farm_details(farm_id)
    if farm is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(farm)

@farm_bp.route("/<int:farm_id>", methods=["PATCH"])
@roles_required(UserType.FARM_OWNER)
def update(farm_id):
    user_id = int(get_jwt_identity())
    farm = get_owned_farm(farm_id, user_id)
    if farm is None:
        return jsonify({"error": "not_found"}), 404

    try:
        data = _farm_write_schema.load(
            request.get_json(silent=True) or {}, partial=True)
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    try:
        farm = update_farm(farm, **data)
    except UnknownRoasterError as err:
        return _unknown_roasters(err)
    return jsonify(farm.to_dict(viewer_id=user_id))


@farm_bp.route("/<int:farm_id>", methods=["DELETE"])
@roles_required(UserType.FARM_OWNER)
def remove(farm_id):
    farm = get_owned_farm(farm_id, int(get_jwt_identity()))
    if farm is None:
        return jsonify({"error": "not_found"}), 404

    delete_farm(farm)
    return "", 204
