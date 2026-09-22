from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError

from app.middleware.auth_middleware import roles_required
from app.models import UserType
from app.schemas.coffee_tree_schema import CoffeeTreeWriteSchema
from app.services import dropbox_service
from app.services.coffee_tree_service import create_tree, list_trees_for_farm
from app.services.farm_service import get_farm_for_user, get_owned_farm

coffee_tree_bp = Blueprint("coffee_tree_bp", __name__, url_prefix="/api/farms/<int:farm_id>/coffee-trees")

_coffee_tree_write_schema = CoffeeTreeWriteSchema()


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

    # The phone chooses its own file names in Dropbox, so only accept paths
    # inside this farm's folder.
    bad = {
        field: ["Not a photo in this farm's Dropbox folder."]
        for field in ("tree_photo_path", "leaf_photo_path")
        if data.get(field) and not dropbox_service.is_photo_path_for_farm(data[field], farm_id)
    }
    if bad:
        return jsonify({"error": "validation_error", "details": bad}), 400

    tree = create_tree(farm_id=farm_id, **data)
    return jsonify(tree.to_dict()), 201


@coffee_tree_bp.route("", methods=["GET"])
@jwt_required()
def list_trees(farm_id):
    if get_farm_for_user(farm_id, int(get_jwt_identity())) is None:
        return jsonify({"error": "not_found"}), 404

    trees = list_trees_for_farm(farm_id)
    return jsonify([tree.to_dict() for tree in trees])
