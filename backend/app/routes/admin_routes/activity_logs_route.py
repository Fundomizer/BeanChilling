from flask import Blueprint, jsonify, request

from app.middleware.admin_guard import require_admin
from app.services.admin_services.logs_services import (
    DEFAULT_LIMIT,
    MAX_LIMIT,
    get_activity_logs,
)

admin_activity_logs_bp = Blueprint(
    "admin_activity_logs_bp", __name__, url_prefix="/api/admin/monitoring"
)
admin_activity_logs_bp.before_request(require_admin)

@admin_activity_logs_bp.get("/act-logs")
def list_activity_logs():
    limit = request.args.get("limit", DEFAULT_LIMIT, type=int)
    offset = request.args.get("offset", 0, type=int)

    logs = get_activity_logs(
        category=request.args.get("category"),
        role=request.args.get("role"),
        search=(request.args.get("search") or "").strip() or None,
        since_days=request.args.get("since_days", type=int),
        limit=max(1, min(limit, MAX_LIMIT)),
        offset=max(0, offset),
    )
    return jsonify({"logs": logs})
