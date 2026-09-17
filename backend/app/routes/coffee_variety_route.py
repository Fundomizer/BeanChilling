from flask import Blueprint, jsonify, request

from app.services.coffee_variety_service import classify_leaf

coffee_variety_bp = Blueprint("coffee_variety_bp", __name__)


@coffee_variety_bp.route("/api/leaf-classifications", methods=["POST"])
def create_leaf_classification():
    if "leaf_image" not in request.files:
        return jsonify({"error": "missing 'leaf_image' file in form data"}), 400

    image_file = request.files["leaf_image"]

    try:
        result = classify_leaf(image_file.read())
    except FileNotFoundError as e:
        return jsonify({"error": str(e)}), 503

    return jsonify(result)
