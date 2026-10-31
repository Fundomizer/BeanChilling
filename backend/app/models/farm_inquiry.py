from datetime import datetime, timezone

from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class FarmInquiry(db.Model):
    """A message a roaster (no account) sent to a farm's owner from the farm's
    page. The owner reads it in the app; the roaster never sees the owner's
    contact details unless the owner shares them."""

    __tablename__ = "farm_inquiry"
    __table_args__ = MYSQL_TABLE_OPTIONS

    inquiry_id = db.Column(db.Integer, primary_key=True)
    farm_id = db.Column(db.Integer, db.ForeignKey("farm.farm_id", ondelete="CASCADE"), nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    # How the owner can reply: an email or a phone number, as typed
    contact = db.Column(db.String(255), nullable=False)
    message = db.Column(db.String(1000), nullable=False)
    # UTC, like CoffeeTree.edited_at
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    # When the owner opened it; None while unread
    read_at = db.Column(db.DateTime)

    def to_dict(self) -> dict:
        return {
            "inquiry_id": self.inquiry_id,
            "farm_id": self.farm_id,
            "farm_name": self.farm.name if self.farm else None,
            "name": self.name,
            "contact": self.contact,
            "message": self.message,
            "created_at": self.created_at.isoformat() + "Z",
            "read": self.read_at is not None,
        }
