import hashlib
import hmac

from flask import Blueprint, current_app, jsonify

health_bp = Blueprint("health_bp", __name__, url_prefix="/api/health")


def server_id() -> str:
    """A stable name for this server, safe to publish.

    Derived from the JWT signing secret, so two backends share an id exactly
    when they would honour each other's login tokens -- which is the sense of
    "same server" the phone app needs. It survives restarts and tunnel address
    changes, and the secret can't be recovered from it (keyed hash, truncated).
    """
    secret = str(current_app.config["JWT_SECRET_KEY"]).encode("utf-8")
    return hmac.new(secret, b"beanchilling-server-id", hashlib.sha256).hexdigest()[:16]


@health_bp.route("", methods=["GET"])
def health():
    """The app's "is the server back?" probe while it's offline.

    Deliberately touches nothing (no database, no auth): its only job is to
    answer quickly, so the phone can tell the server is reachable again. It
    also says which server answered, so the app never mistakes a different
    backend for its own when the address changes (services/serverIdentity.ts).
    """
    return jsonify({"status": "ok", "server_id": server_id()})
