from app.extensions import db
from app.models import Farm


def create_farm(owner_id: int, name: str, altitude=None, processes=None, size=None) -> Farm:
    farm = Farm(
        farm_owner_id=owner_id,
        name=name,
        altitude=altitude,
        processes=processes,
        size=size,
    )
    db.session.add(farm)
    db.session.commit()
    return farm


def list_farms_for_user(user_id: int) -> list[Farm]:
    # Ownership only for now -- farm_user (shared/roaster access) isn't
    # wired into listing yet, since no sharing/invite flow exists to
    # populate it.
    return Farm.query.filter_by(farm_owner_id=user_id).all()


def get_farm_for_user(farm_id: int, user_id: int) -> Farm | None:
    return Farm.query.filter_by(farm_id=farm_id, farm_owner_id=user_id).first()
