from flask import Blueprint, current_app, jsonify
from app.services.admin_services.farm_management_services import get_farms

admin_farms_bp = Blueprint("admin_farms_bp", __name__,
                           url_prefix="/api/admin/management")

@admin_farms_bp.get("/farms")
def list_farms():
    return jsonify({"farms": get_farms()})
