from datetime import date

from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class SupportTicket(db.Model):
    """A Help & Support submission (thesis Figure 26/41): a title and a
    description a signed-in user reports an issue with. Not in the original
    ERD dump. Write side only for now, same as ActivityLog before the
    Activity Logs screens could read it back -- nothing serves these to an
    admin view yet, since the admin interface itself is deprioritized."""

    __tablename__ = "support_ticket"
    __table_args__ = MYSQL_TABLE_OPTIONS

    ticket_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.user_id", ondelete="CASCADE"))
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.String(2000), nullable=False)
    date_created = db.Column(db.Date, nullable=False, default=date.today)

    def to_dict(self) -> dict:
        return {
            "ticket_id": self.ticket_id,
            "title": self.title,
            "description": self.description,
            "date_created": self.date_created.isoformat() if self.date_created else None,
        }
