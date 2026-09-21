from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required

from app.services.activity_log_service import list_for_user

activity_log_bp = Blueprint("activity_log_bp", __name__, url_prefix="/api/activity-logs")


@activity_log_bp.route("", methods=["GET"])
@jwt_required()
def list_logs():
    logs = list_for_user(int(get_jwt_identity()))
    return jsonify([log.to_dict() for log in logs])
