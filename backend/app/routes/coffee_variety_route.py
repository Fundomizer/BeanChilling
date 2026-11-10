from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

from app.services.coffee_variety_service import classify_leaf
from app.services.photo_sanity_service import check_foliage_plausibility

coffee_variety_bp = Blueprint("coffee_variety_bp", __name__)


# Signed-in users only: every call runs model inference, so an open endpoint
# is free CPU for anyone who can reach the server.
@coffee_variety_bp.route("/api/leaf-classifications", methods=["POST"])
@jwt_required()
def create_leaf_classification():
    if "leaf_image" not in request.files:
        return jsonify({"error": "missing 'leaf_image' file in form data"}), 400

    image_bytes = request.files["leaf_image"].read()

    try:
        result = classify_leaf(image_bytes)
    except FileNotFoundError as e:
        return jsonify({"error": str(e)}), 503

    # A soft, non-blocking sanity check (adviser's guidance, 2026-09-29):
    # nothing previously verified the upload was actually a leaf photo at
    # all. Runs on the same bytes already sent for classification -- no
    # extra upload, no change to the direct-to-Dropbox photo architecture
    # (thesis 2.4.2), since this only ever looks at the leaf photo, which
    # already passes through this endpoint for the variety suggestion.
    result.update(check_foliage_plausibility(image_bytes))
    # A retrained model with a "not a coffee leaf" class has the last word:
    # the owner is warned the same way, and can still save (paper 3.5).
    if result.get("not_coffee_leaf"):
        result["plausible_leaf"] = False

    return jsonify(result)
