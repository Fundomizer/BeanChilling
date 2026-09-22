from app.extensions import db
from app.models import SupportTicket
from app.services import activity_log_service


def create_ticket(user_id: int, title: str, description: str) -> SupportTicket:
    ticket = SupportTicket(user_id=user_id, title=title, description=description)
    db.session.add(ticket)
    db.session.commit()

    activity_log_service.record(
        user_id=user_id,
        title=f"Support request submitted - {title}",
        description="A Help & Support request was sent.",
        category="support",
    )
    return ticket
