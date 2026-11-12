from flask import Blueprint, jsonify, request, send_file
from io import BytesIO
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError

from app.middleware.auth_middleware import roles_required
from app.models import UserType
from app.schemas.farm_schema import BoundarySchema, FarmWriteSchema
from app.services.export_service import export_file_name, farm_workbook, owner_workbook
from app.services.boundary_service import farm_boundary, reset_boundary, ring_problem, set_boundary
from app.services.harvest_estimate_service import harvest_summary
from app.services.farm_service import (
    create_farm,
    delete_farm,
    filter_farms,
    get_any_farm,
    get_farm_for_user,
    get_owned_farm,
    list_all_farms,
    list_farms_for_user,
    update_farm,
    get_farm_details,
)

farm_bp = Blueprint("farm_bp", __name__, url_prefix="/api/farms")

_farm_write_schema = FarmWriteSchema()
_boundary_schema = BoundarySchema()


def _owner_has_farm_named(owner_id: int, name: str | None, except_id: int | None = None) -> bool:
    wanted = (name or "").strip().lower()
    return bool(wanted) and any(
        (farm.name or "").strip().lower() == wanted and farm.farm_id != except_id
        for farm in list_farms_for_user(owner_id)
    )


@farm_bp.route("", methods=["POST"])
@roles_required(UserType.FARM_OWNER)
def create():
    try:
        data = _farm_write_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    owner_id = int(get_jwt_identity())
    # Two farms of one owner with the same name can't be told apart on any
    # list (Figma redesign "Add farm · duplicate name")
    if _owner_has_farm_named(owner_id, data.get("name")):
        return jsonify({"error": "validation_error", "details": {"name": ["You already have a farm with this name."]}}), 400
    farm = create_farm(owner_id=owner_id, **data)
    return jsonify(farm.to_dict(viewer_id=owner_id)), 201


# Signing in is optional for reading farms: someone without an account can
# browse every farm read-only (to_guest_dict leaves out who owns it).
# Signed-in owners see their own farms.
@farm_bp.route("", methods=["GET"])
@jwt_required(optional=True)
def list_farms():
    identity = get_jwt_identity()
    if identity is None:
        farms = filter_farms(
            list_all_farms(),
            variety=request.args.get("variety"),
            municipality=request.args.get("municipality"),
            harvest_month=request.args.get("harvest_month", type=int),
        )
        return jsonify([farm.to_guest_dict() for farm in farms])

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

@farm_bp.route("/<int:farm_id>/harvest-summary", methods=["GET"])
@jwt_required(optional=True)
def get_harvest_summary(farm_id):
    """Latest recorded harvest and the estimated next harvest, readable
    without an account like the rest of a farm's public page."""
    if get_any_farm(farm_id) is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(harvest_summary(farm_id))


@farm_bp.route("/<int:farm_id>/boundary", methods=["GET"])
@jwt_required(optional=True)
def get_boundary(farm_id):
    """The farm's outline for the map: the owner's own if they drew one,
    otherwise a 15 m outline around the trees. Public like the farm's trees."""
    farm = get_any_farm(farm_id)
    if farm is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(farm_boundary(farm))


@farm_bp.route("/<int:farm_id>/boundary", methods=["PUT"])
@roles_required(UserType.FARM_OWNER)
def put_boundary(farm_id):
    farm = get_owned_farm(farm_id, int(get_jwt_identity()))
    if farm is None:
        return jsonify({"error": "not_found"}), 404

    try:
        data = _boundary_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400
    ring = [list(point) for point in data["polygon"]]
    problem = ring_problem(ring)
    if problem:
        return jsonify({"error": "validation_error", "details": {"polygon": [problem]}}), 400
    return jsonify(set_boundary(farm, ring))


@farm_bp.route("/<int:farm_id>/boundary", methods=["DELETE"])
@roles_required(UserType.FARM_OWNER)
def delete_boundary(farm_id):
    """Back to the automatic outline."""
    farm = get_owned_farm(farm_id, int(get_jwt_identity()))
    if farm is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(reset_boundary(farm))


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

    if "name" in data and _owner_has_farm_named(user_id, data["name"], except_id=farm.farm_id):
        return jsonify({"error": "validation_error", "details": {"name": ["You already have a farm with this name."]}}), 400
    farm = update_farm(farm, **data)
    return jsonify(farm.to_dict(viewer_id=user_id))


@farm_bp.route("/<int:farm_id>", methods=["DELETE"])
@roles_required(UserType.FARM_OWNER)
def remove(farm_id):
    farm = get_owned_farm(farm_id, int(get_jwt_identity()))
    if farm is None:
        return jsonify({"error": "not_found"}), 404

    delete_farm(farm)
    return "", 204


@farm_bp.route("/export", methods=["GET"])
@roles_required(UserType.FARM_OWNER)
def export_all():
    """Settings › Export to Excel: all of the owner's farms, trees and harvests."""
    return send_file(
        BytesIO(owner_workbook(list_farms_for_user(int(get_jwt_identity())))),
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        as_attachment=True,
        download_name="my-farms-beanchilling.xlsx",
    )


@farm_bp.route("/<int:farm_id>/export", methods=["GET"])
@roles_required(UserType.FARM_OWNER)
def export(farm_id):
    """The farm, its trees and its harvests as an Excel workbook."""
    farm = get_owned_farm(farm_id, int(get_jwt_identity()))
    if farm is None:
        return jsonify({"error": "not_found"}), 404
    return send_file(
        BytesIO(farm_workbook(farm)),
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        as_attachment=True,
        download_name=export_file_name(farm),
    )

