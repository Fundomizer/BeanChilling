from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError

from app.middleware.auth_middleware import roles_required
from app.models import UserType
from app.schemas.farm_schema import FarmWriteSchema
from app.services.farm_service import create_farm, get_farm_for_user, list_farms_for_user

farm_bp = Blueprint("farm_bp", __name__, url_prefix="/api/farms")

_farm_write_schema = FarmWriteSchema()


@farm_bp.route("", methods=["POST"])
@roles_required(UserType.FARM_OWNER)
def create():
    try:
        data = _farm_write_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    farm = create_farm(owner_id=int(get_jwt_identity()), **data)
    return jsonify(farm.to_dict()), 201


@farm_bp.route("", methods=["GET"])
@jwt_required()
def list_farms():
    farms = list_farms_for_user(int(get_jwt_identity()))
    return jsonify([farm.to_dict() for farm in farms])


@farm_bp.route("/<int:farm_id>", methods=["GET"])
@jwt_required()
def get_farm(farm_id):
    farm = get_farm_for_user(farm_id, int(get_jwt_identity()))
    if farm is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(farm.to_dict())
