"""JSON error responses for the whole API, so a client never has to parse
Flask's default HTML error pages."""
from flask import jsonify, request


def register_error_handlers(app):
    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "not_found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "method_not_allowed"}), 405

    @app.errorhandler(500)
    def internal_server_error(err):
        _log_server_error(err)
        return jsonify({"error": "internal_server_error"}), 500


def _log_server_error(err) -> None:
    """Leaves the crash in the system log the admin reads (Objective 6), so a
    failure on someone's phone doesn't go unnoticed. Never allowed to fail the
    error response itself."""
    from app.extensions import db
    from app.services import activity_log_service

    cause = getattr(err, "original_exception", None) or err
    try:
        # Whatever the crashed request left half-written must not ride along
        db.session.rollback()
        activity_log_service.record(
            user_id=None,
            title="Server Error",
            description=f"{request.method} {request.path}: {type(cause).__name__}: {cause}"[:255],
            category="server_error",
        )
    except Exception:  # noqa: BLE001 -- logging is best-effort here
        db.session.rollback()
