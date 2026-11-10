from flask import Blueprint, current_app, jsonify
from app.services.admin_services.farm_management_services import get_farm_trees, get_farms
from app.middleware.admin_guard import require_admin

admin_farms_bp = Blueprint("admin_farms_bp", __name__,
                           url_prefix="/api/admin/management")
admin_farms_bp.before_request(require_admin)

@admin_farms_bp.get("/farms")
def list_farms():
    return jsonify({"farms": get_farms()})



@admin_farms_bp.get("/farms/<int:farm_id>/trees")
def list_farm_trees(farm_id):
    # Every tree profile on the farm (paper Table 8, Objective 6).
    result = get_farm_trees(farm_id)
    if result is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(result)
