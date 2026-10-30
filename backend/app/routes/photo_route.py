from flask import Blueprint, jsonify, redirect
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.extensions import db
from app.middleware.auth_middleware import roles_required
from app.models import CoffeeTree, UserType
from app.services import dropbox_service
from app.services.coffee_tree_service import get_tree_for_user
from app.services.farm_service import get_owned_farm

photo_bp = Blueprint("photo_bp", __name__, url_prefix="/api")


def _storage_error(err: Exception):
    if isinstance(err, dropbox_service.DropboxNotConfiguredError):
        return jsonify({"error": "photo_storage_not_configured"}), 503
    return jsonify({"error": "photo_storage_unavailable"}), 502


@photo_bp.route("/farms/<int:farm_id>/photo-upload-sessions", methods=["POST"])
@roles_required(UserType.FARM_OWNER)
def create_upload_session(farm_id):
    """What the phone needs to upload a photo straight to Dropbox: a short-lived
    token, the URL, and the folder this farm's photos must go in."""
    if get_owned_farm(farm_id, int(get_jwt_identity())) is None:
        return jsonify({"error": "not_found"}), 404

    try:
        token, expires_in = dropbox_service.get_access_token()
    except (dropbox_service.DropboxNotConfiguredError, dropbox_service.DropboxError) as err:
        return _storage_error(err)

    return jsonify({
        "access_token": token,
        "expires_in": expires_in,
        "upload_url": dropbox_service.UPLOAD_URL,
        "folder": dropbox_service.folder_for_farm(farm_id),
    })


@photo_bp.route("/coffee-trees/<int:tree_id>", methods=["GET"])
@jwt_required(optional=True)
def get_tree(tree_id):
    """A single tree by id, for the QR-scan flow (thesis 3.1: scanning a tree's
    QR code retrieves its profile). The QR code only encodes `TREE-<id>`, not
    which farm the tree is under, so this isn't nested under a farm's own
    coffee-trees route -- same visibility rule as everything else here (the
    owner when signed in). Without an account the tree is
    still found (thesis Table 8: a roaster scans a QR code without logging in),
    as the same guest view the farm's tree list gives."""
    identity = get_jwt_identity()
    if identity is None:
        tree = db.session.get(CoffeeTree, tree_id)
        if tree is None:
            return jsonify({"error": "not_found"}), 404
        return jsonify(tree.to_guest_dict())

    tree = get_tree_for_user(tree_id, int(identity))
    if tree is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(tree.to_dict())


@photo_bp.route("/coffee-trees/<int:tree_id>/photos/<kind>", methods=["GET"])
@jwt_required(optional=True)
def get_photo(tree_id, kind):
    """Sends the requester to a temporary Dropbox link for the tree's photo, if
    they may see the tree: anyone without an account (like the rest of a
    tree's profile), or its owner when signed in."""
    identity = get_jwt_identity()
    tree = db.session.get(CoffeeTree, tree_id) if identity is None else get_tree_for_user(tree_id, int(identity))
    path = {"tree": tree.tree_photo_path, "leaf": tree.leaf_photo_path}.get(kind) if tree else None
    if not path:
        return jsonify({"error": "not_found"}), 404

    try:
        return redirect(dropbox_service.temporary_link(path), code=302)
    except (dropbox_service.DropboxNotConfiguredError, dropbox_service.DropboxError) as err:
        return _storage_error(err)
