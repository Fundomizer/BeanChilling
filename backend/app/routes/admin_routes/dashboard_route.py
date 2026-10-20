# app/routes/admin_routes/dashboard_admin_route.py
from flask import Blueprint, jsonify

from app.middleware.admin_guard import require_admin
from app.services.admin_services.dashboard_service import get_dashboard

admin_dashboard_bp = Blueprint("admin_dashboard_bp", __name__, url_prefix="/api/admin/dashboard")
admin_dashboard_bp.before_request(require_admin)


@admin_dashboard_bp.get("/summary")
def dashboard():
    return jsonify(get_dashboard())