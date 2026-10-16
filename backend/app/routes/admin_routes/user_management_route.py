from flask import Blueprint, current_app, jsonify
from app.services.admin_services.user_management_services import get_users
from app.middleware.admin_guard import require_admin

admin_users_bp = Blueprint("admin_users_bp", __name__,
                           url_prefix="/api/admin/management")
admin_users_bp.before_request(require_admin)

@admin_users_bp.get("/users")
def list_users():
    return ({"users": get_users()})
