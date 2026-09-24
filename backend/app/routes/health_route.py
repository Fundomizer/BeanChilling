from flask import Blueprint, jsonify

health_bp = Blueprint("health_bp", __name__, url_prefix="/api/health")


@health_bp.route("", methods=["GET"])
def health():
    """The app's "is the server back?" probe while it's offline.

    Deliberately touches nothing (no database, no auth): its only job is to
    answer quickly, so the phone can tell the server is reachable again.
    """
    return jsonify({"status": "ok"})
