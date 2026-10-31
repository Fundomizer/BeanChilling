from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError

from app.middleware.auth_middleware import roles_required
from app.models import UserType
from app.schemas.harvest_schema import HarvestRecordWriteSchema
from app.services.farm_service import get_owned_farm
from app.services.harvest_service import (
    HARVEST_METHODS,
    QUALITY_GRADES,
    UNITS,
    create_harvest,
    delete_harvest,
    get_harvest_for_user,
    get_owned_harvest,
    list_harvests_for_user,
    overview_for_user,
    update_harvest,
)

harvest_bp = Blueprint("harvest_bp", __name__, url_prefix="/api/harvests")

_harvest_write_schema = HarvestRecordWriteSchema()


@harvest_bp.route("/options", methods=["GET"])
@jwt_required()
def options():
    return jsonify({
        "units": UNITS,
        "quality_grades": QUALITY_GRADES,
        "harvest_methods": HARVEST_METHODS,
    })


@harvest_bp.route("/overview", methods=["GET"])
@jwt_required()
def overview():
    return jsonify(overview_for_user(int(get_jwt_identity())))


@harvest_bp.route("", methods=["POST"])
@roles_required(UserType.FARM_OWNER)
def create():
    try:
        data = _harvest_write_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    # Same not-found-over-403 treatment as coffee_tree_route.create, so a
    # client can't use the response to probe which farm ids exist.
    if get_owned_farm(data["farm_id"], int(get_jwt_identity())) is None:
        return jsonify({"error": "not_found"}), 404

    data.pop("edited_at", None)  # a new record is stamped with now
    harvest = create_harvest(**data)
    return jsonify(harvest.to_dict()), 201


@harvest_bp.route("", methods=["GET"])
@jwt_required()
def list_harvests():
    harvests = list_harvests_for_user(int(get_jwt_identity()))
    return jsonify([harvest.to_dict() for harvest in harvests])


@harvest_bp.route("/<int:harvest_id>", methods=["GET"])
@jwt_required()
def get_harvest(harvest_id):
    harvest = get_harvest_for_user(harvest_id, int(get_jwt_identity()))
    if harvest is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(harvest.to_dict())


@harvest_bp.route("/<int:harvest_id>", methods=["PATCH"])
@roles_required(UserType.FARM_OWNER)
def update(harvest_id):
    harvest = get_owned_harvest(harvest_id, int(get_jwt_identity()))
    if harvest is None:
        return jsonify({"error": "not_found"}), 404

    try:
        data = _harvest_write_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    # The route is already scoped to this harvest's farm -- moving a record
    # to a different farm isn't a use case here, so farm_id is dropped rather
    # than honored.
    data.pop("farm_id", None)
    update_harvest(harvest, **data)
    return jsonify(harvest.to_dict())


@harvest_bp.route("/<int:harvest_id>", methods=["DELETE"])
@roles_required(UserType.FARM_OWNER)
def remove(harvest_id):
    harvest = get_owned_harvest(harvest_id, int(get_jwt_identity()))
    if harvest is None:
        return jsonify({"error": "not_found"}), 404

    delete_harvest(harvest)
    return "", 204
