from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError

from app.middleware.auth_middleware import roles_required
from app.models import UserType
from app.schemas.coffee_tree_schema import CoffeeTreeWriteSchema
from app.services import dropbox_service
from app.services.coffee_tree_service import (
    create_tree,
    delete_tree,
    get_owned_tree,
    list_trees_for_farm,
    update_tree,
)
from app.services.farm_service import get_any_farm, get_farm_for_user, get_owned_farm

coffee_tree_bp = Blueprint("coffee_tree_bp", __name__, url_prefix="/api/farms/<int:farm_id>/coffee-trees")

_coffee_tree_write_schema = CoffeeTreeWriteSchema()


def _invalid_photo_paths(data: dict, farm_id: int) -> dict:
    # The phone chooses its own file names in Dropbox, so only accept paths
    # inside this farm's folder.
    return {
        field: ["Not a photo in this farm's Dropbox folder."]
        for field in ("tree_photo_path", "leaf_photo_path")
        if data.get(field) and not dropbox_service.is_photo_path_for_farm(data[field], farm_id)
    }


@coffee_tree_bp.route("", methods=["POST"])
@roles_required(UserType.FARM_OWNER)
def create(farm_id):
    # Scoped to farms the requester owns -- same as farm_route.get_farm, this
    # returns 404 rather than 403 for someone else's farm so a client can't
    # use the response to probe which farm ids exist.
    if get_owned_farm(farm_id, int(get_jwt_identity())) is None:
        return jsonify({"error": "not_found"}), 404

    try:
        data = _coffee_tree_write_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    bad = _invalid_photo_paths(data, farm_id)
    if bad:
        return jsonify({"error": "validation_error", "details": bad}), 400

    data.pop("edited_at", None)  # a new record is stamped with now
    tree = create_tree(farm_id=farm_id, **data)
    return jsonify(tree.to_dict()), 201


@coffee_tree_bp.route("", methods=["GET"])
@jwt_required(optional=True)
def list_trees(farm_id):
    # Without an account any farm's trees can be browsed, minus their photos
    # (see farm_route.list_farms)
    identity = get_jwt_identity()
    if identity is None:
        if get_any_farm(farm_id) is None:
            return jsonify({"error": "not_found"}), 404
        return jsonify([tree.to_guest_dict() for tree in list_trees_for_farm(farm_id)])

    if get_farm_for_user(farm_id, int(identity)) is None:
        return jsonify({"error": "not_found"}), 404

    trees = list_trees_for_farm(farm_id)
    return jsonify([tree.to_dict() for tree in trees])


@coffee_tree_bp.route("/<int:tree_id>", methods=["PATCH"])
@roles_required(UserType.FARM_OWNER)
def update(farm_id, tree_id):
    # Thesis Figure 15 ("Edit Coffee Plants"): selecting a documented plant
    # lets the owner edit its details, retake its photos, or delete it --
    # this and the DELETE route below close that gap.
    tree = get_owned_tree(farm_id, tree_id, int(get_jwt_identity()))
    if tree is None:
        return jsonify({"error": "not_found"}), 404

    try:
        data = _coffee_tree_write_schema.load(request.get_json(silent=True) or {}, partial=True)
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    bad = _invalid_photo_paths(data, farm_id)
    if bad:
        return jsonify({"error": "validation_error", "details": bad}), 400

    tree = update_tree(tree, **data)
    return jsonify(tree.to_dict())


@coffee_tree_bp.route("/<int:tree_id>", methods=["DELETE"])
@roles_required(UserType.FARM_OWNER)
def remove(farm_id, tree_id):
    tree = get_owned_tree(farm_id, tree_id, int(get_jwt_identity()))
    if tree is None:
        return jsonify({"error": "not_found"}), 404

    delete_tree(tree)
    return "", 204
