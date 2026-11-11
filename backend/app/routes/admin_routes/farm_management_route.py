from flask import Blueprint, current_app, jsonify
from app.middleware.admin_guard import require_admin
from app.exceptions.farm_exceptions import FarmNotFoundError
from app.services.admin_services.farm_management_services import (
    get_farm_details,
    get_farm_harvests,
    get_farm_trees,
    get_farms
)

admin_farms_bp = Blueprint("admin_farms_bp", __name__,
                           url_prefix="/api/admin/management")
admin_farms_bp.before_request(require_admin)


@admin_farms_bp.get("/farms")
def list_farms():
    return jsonify({"farms": get_farms()})


@admin_farms_bp.get("/farms/<int:farm_id>")
def farm_details(farm_id: int):
    try:
        return jsonify({"farm": get_farm_details(farm_id)})
    except FarmNotFoundError:
        return jsonify({"error": "farm_not_found"}), 404


@admin_farms_bp.get("/farms/<int:farm_id>/trees")
def list_farm_trees(farm_id: int):
    try:
        return jsonify({"trees": get_farm_trees(farm_id)})
    except FarmNotFoundError:
        return jsonify({"error": "farm_not_found"}), 404


@admin_farms_bp.get("/farms/<int:farm_id>/harvests")
def list_farm_harvests(farm_id: int):
    return jsonify({"harvests": get_farm_harvests(farm_id)})
