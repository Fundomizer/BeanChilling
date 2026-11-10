from flask import Blueprint, jsonify, send_file
from flask_jwt_extended import get_jwt_identity

from app.extensions import db
from app.middleware.admin_guard import require_admin
from app.models import User
from app.services import activity_log_service
from app.services.admin_services import backup_service

# Paper Table 8: the System Administrator performs backups.
admin_backups_bp = Blueprint("admin_backups_bp", __name__, url_prefix="/api/admin/system/backups")
admin_backups_bp.before_request(require_admin)


@admin_backups_bp.get("")
def list_backups():
    return jsonify({"backups": backup_service.list_backups()})


@admin_backups_bp.post("")
def create_backup():
    admin = db.session.get(User, int(get_jwt_identity()))
    entry = backup_service.create_backup(created_by=admin.email if admin else None)
    activity_log_service.record(
        user_id=admin.user_id if admin else None,
        farm_id=None,
        title="Backup created",
        description=f"Database backup {entry['name']} was created.",
        category="system",
    )
    return jsonify(entry), 201


@admin_backups_bp.get("/<name>")
def download_backup(name):
    path = backup_service.backup_path(name)
    if path is None:
        return jsonify({"error": "not_found"}), 404
    return send_file(path, mimetype="application/gzip", as_attachment=True, download_name=path.name)
