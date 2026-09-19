"""Role-based access control for routes built on top of auth.

Not used by anything yet (there's no Farm/Tree CRUD to protect until that
module is built), but this is the hook future routes plug into instead of
each reinventing role checks:

    from app.middleware.auth_middleware import roles_required
    from app.models import UserType

    @tree_bp.route("/api/coffee-trees", methods=["POST"])
    @roles_required(UserType.FARM_OWNER)
    def create_tree():
        ...
"""
from functools import wraps

from flask import jsonify
from flask_jwt_extended import get_jwt, verify_jwt_in_request


def roles_required(*allowed_types: str):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            claims = get_jwt()
            if claims.get("role") not in allowed_types:
                return jsonify({"error": "forbidden"}), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator
