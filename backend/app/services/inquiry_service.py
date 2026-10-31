"""Roasters' messages to farm owners (no account needed to send one). The
form is public, so sending is rate-limited (inquiry_throttle.py)."""
from datetime import datetime, timezone

from app.extensions import db
from app.models import Farm, FarmInquiry
from app.services import activity_log_service


def create_inquiry(farm: Farm, name: str, contact: str, message: str) -> FarmInquiry:
    inquiry = FarmInquiry(farm_id=farm.farm_id, name=name.strip(), contact=contact.strip(), message=message.strip())
    db.session.add(inquiry)
    db.session.commit()

    activity_log_service.record(
        user_id=farm.farm_owner_id,
        farm_id=farm.farm_id,
        title=f"New inquiry - {inquiry.name}",
        description=f"A roaster wrote about {farm.name}.",
        category="inquiry",
    )
    return inquiry


def list_for_owner(owner_id: int) -> list[FarmInquiry]:
    return (
        FarmInquiry.query.join(Farm, FarmInquiry.farm_id == Farm.farm_id)
        .filter(Farm.farm_owner_id == owner_id)
        .order_by(FarmInquiry.created_at.desc(), FarmInquiry.inquiry_id.desc())
        .all()
    )


def get_owned_inquiry(inquiry_id: int, owner_id: int) -> FarmInquiry | None:
    return (
        FarmInquiry.query.join(Farm, FarmInquiry.farm_id == Farm.farm_id)
        .filter(FarmInquiry.inquiry_id == inquiry_id, Farm.farm_owner_id == owner_id)
        .first()
    )


def mark_read(inquiry: FarmInquiry) -> FarmInquiry:
    if inquiry.read_at is None:
        inquiry.read_at = datetime.now(timezone.utc).replace(tzinfo=None)
        db.session.commit()
    return inquiry


def delete_inquiry(inquiry: FarmInquiry) -> None:
    db.session.delete(inquiry)
    db.session.commit()
