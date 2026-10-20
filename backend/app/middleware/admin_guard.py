from flask import jsonify, request
from flask_jwt_extended import get_jwt, verify_jwt_in_request

from app.models import UserType


def require_admin():
    # Preflight bulshitry so that Flask returns the headers
    if request.method == "OPTIONS":
        return None

    verify_jwt_in_request()
    if get_jwt().get("role") != UserType.SYSTEM_ADMINISTRATOR:
        return jsonify({"error": "forbidden"}), 403