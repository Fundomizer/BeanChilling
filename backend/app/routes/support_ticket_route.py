from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError

from app.schemas.support_ticket_schema import SupportTicketWriteSchema
from app.services.support_ticket_service import create_ticket

support_ticket_bp = Blueprint("support_ticket_bp", __name__, url_prefix="/api/support-tickets")

_support_ticket_write_schema = SupportTicketWriteSchema()


@support_ticket_bp.route("", methods=["POST"])
@jwt_required()
def create():
    try:
        data = _support_ticket_write_schema.load(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify({"error": "validation_error", "details": err.messages}), 400

    ticket = create_ticket(user_id=int(get_jwt_identity()), **data)
    return jsonify(ticket.to_dict()), 201
