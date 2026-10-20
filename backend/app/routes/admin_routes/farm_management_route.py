from flask import Blueprint, current_app, jsonify
from app.services.admin_services.farm_management_services import get_farms
from app.middleware.admin_guard import require_admin

admin_farms_bp = Blueprint("admin_farms_bp", __name__,
                           url_prefix="/api/admin/management")
admin_farms_bp.before_request(require_admin)

@admin_farms_bp.get("/farms")
def list_farms():
    return jsonify({"farms": get_farms()})
