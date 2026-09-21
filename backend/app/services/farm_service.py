from app.extensions import db
from app.models import Farm
from app.services import activity_log_service


def create_farm(owner_id: int, name: str, coordinates=None, **fields) -> Farm:
    farm = Farm(
        farm_owner_id=owner_id,
        name=name,
        coordinate=Farm.encode_coordinates(coordinates),
        **fields,
    )
    db.session.add(farm)
    db.session.commit()

    activity_log_service.record(
        user_id=owner_id,
        farm_id=farm.farm_id,
        title=f"Farm added - {name}",
        description=f"{name} was registered.",
        category="farm",
    )
    return farm


def list_farms_for_user(user_id: int) -> list[Farm]:
    # Ownership only for now -- farm_user (shared/roaster access) isn't
    # wired into listing yet, since no sharing/invite flow exists to
    # populate it.
    return Farm.query.filter_by(farm_owner_id=user_id).all()


def get_farm_for_user(farm_id: int, user_id: int) -> Farm | None:
    return Farm.query.filter_by(farm_id=farm_id, farm_owner_id=user_id).first()


def update_farm(farm: Farm, **fields) -> Farm:
    if "coordinates" in fields:
        farm.coordinate = Farm.encode_coordinates(fields.pop("coordinates"))
    for key, value in fields.items():
        setattr(farm, key, value)
    db.session.commit()

    activity_log_service.record(
        user_id=farm.farm_owner_id,
        farm_id=farm.farm_id,
        title=f"Farm info updated - {farm.name}",
        description="Farm details were modified.",
        category="farm",
    )
    return farm


def delete_farm(farm: Farm) -> None:
    owner_id, name = farm.farm_owner_id, farm.name
    # Its trees and harvests go with it (see the cascade on Farm's relationships).
    db.session.delete(farm)
    db.session.commit()

    # No farm_id on this entry: the table cascades on it, so tying the entry
    # to the farm it records the removal of would delete it again.
    activity_log_service.record(
        user_id=owner_id,
        title=f"Farm removed - {name}",
        description=f"{name} and its records were deleted.",
        category="farm",
    )
