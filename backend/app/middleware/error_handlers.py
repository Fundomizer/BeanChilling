"""JSON error responses for the whole API, so a client never has to parse
Flask's default HTML error pages."""
from flask import jsonify


def register_error_handlers(app):
    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "not_found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "method_not_allowed"}), 405

    @app.errorhandler(500)
    def internal_server_error(_err):
        return jsonify({"error": "internal_server_error"}), 500
