from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity

from app.middleware.auth_middleware import roles_required
from app.models import UserType
from app.services.inquiry_service import delete_inquiry, get_owned_inquiry, list_for_owner, mark_read

# The owner's side. Sending one is POST /api/farms/<id>/inquiries (farm_route),
# next to the rest of a farm's public page.
inquiry_bp = Blueprint("inquiry_bp", __name__, url_prefix="/api/inquiries")


@inquiry_bp.route("", methods=["GET"])
@roles_required(UserType.FARM_OWNER)
def list_inquiries():
    return jsonify([inquiry.to_dict() for inquiry in list_for_owner(int(get_jwt_identity()))])


@inquiry_bp.route("/<int:inquiry_id>/read", methods=["POST"])
@roles_required(UserType.FARM_OWNER)
def read(inquiry_id):
    inquiry = get_owned_inquiry(inquiry_id, int(get_jwt_identity()))
    if inquiry is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(mark_read(inquiry).to_dict())


@inquiry_bp.route("/<int:inquiry_id>", methods=["DELETE"])
@roles_required(UserType.FARM_OWNER)
def remove(inquiry_id):
    inquiry = get_owned_inquiry(inquiry_id, int(get_jwt_identity()))
    if inquiry is None:
        return jsonify({"error": "not_found"}), 404
    delete_inquiry(inquiry)
    return "", 204
