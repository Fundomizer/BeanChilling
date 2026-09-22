from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError

from app.middleware.auth_middleware import roles_required
from app.models import UserType
from app.schemas.farm_schema import FarmWriteSchema
from app.services.farm_service import (
    create_farm,
    delete_farm,
    get_farm_for_user,
    get_owned_farm,
    list_farms_for_user,
    update_farm,
    UnknownRoasterError,
)

farm_bp = Blueprint("farm_bp", __name__, url_prefix="/api/farms")

_farm_write_schema = FarmWriteSchema()


def _unknown_roasters(err: UnknownRoasterError):
    messages = [f"No coffee roaster account for {email}." for email in err.emails]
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


@farm_bp.route("", methods=["GET"])
@jwt_required()
def list_farms():
    user_id = int(get_jwt_identity())
    return jsonify([farm.to_dict(viewer_id=user_id) for farm in list_farms_for_user(user_id)])


@farm_bp.route("/<int:farm_id>", methods=["GET"])
@jwt_required()
def get_farm(farm_id):
    user_id = int(get_jwt_identity())
    farm = get_farm_for_user(farm_id, user_id)
    if farm is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(farm.to_dict(viewer_id=user_id))


@farm_bp.route("/<int:farm_id>", methods=["PATCH"])
@roles_required(UserType.FARM_OWNER)
def update(farm_id):
    user_id = int(get_jwt_identity())
    farm = get_owned_farm(farm_id, user_id)
    if farm is None:
        return jsonify({"error": "not_found"}), 404

    try:
        data = _farm_write_schema.load(request.get_json(silent=True) or {}, partial=True)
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
