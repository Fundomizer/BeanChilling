from sqlalchemy import func
from sqlalchemy.orm import joinedload, selectinload

from app.extensions import db
from app.models import Farm, FarmUser, User, UserType
from app.services import activity_log_service

# Farm.to_dict() touches self.owner, self.trees (via dashboard_service), and
# self.access_grants[*].user for every farm it serializes. Without this, each
# of those is a separate lazy-loaded query per farm (an N+1), invisible with
# a couple of test farms but scaling directly with real plantation data.
# Eager-loading them here turns listing N farms into a small constant number
# of queries instead of roughly 4xN.
_EAGER_LOAD = (
    joinedload(Farm.owner),
    selectinload(Farm.trees),
    selectinload(Farm.harvests),
    selectinload(Farm.access_grants).selectinload(FarmUser.user),
)


class UnknownRoasterError(Exception):
    """Emails in a farm's Permissions list that aren't active coffee roasters."""

    def __init__(self, emails: list[str]):
        super().__init__(", ".join(emails))
        self.emails = emails


def create_farm(owner_id: int, name: str, coordinates=None, permissions=None, **fields) -> Farm:
    # Resolve the roasters before writing anything, so a typo'd email doesn't
    # leave a half-created farm behind.
    roasters = _resolve_roasters(permissions)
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
    _apply_roasters(farm, roasters)
    return farm


def visible_to(user_id: int):
    """SQL condition for the farms a user may *look at*: their own, plus any an
    owner has granted them. Anything that reads farm data (trees, harvests)
    filters on this so the access rule lives in one place; anything that
    changes data uses get_owned_farm instead."""
    granted = db.select(FarmUser.farm_id).where(FarmUser.user_id == user_id)
    return db.or_(Farm.farm_owner_id == user_id, Farm.farm_id.in_(granted))


def list_farms_for_user(user_id: int) -> list[Farm]:
    """Farms the user owns plus farms an owner has granted them access to."""
    return (
        Farm.query.filter(visible_to(user_id))
        .options(*_EAGER_LOAD)
        .order_by(Farm.farm_id)
        .all()
    )


def get_farm_for_user(farm_id: int, user_id: int) -> Farm | None:
    """A farm the user may look at (owned or granted) -- for read routes."""
    return (
        Farm.query.filter(Farm.farm_id == farm_id, visible_to(user_id))
        .options(*_EAGER_LOAD)
        .first()
    )


def get_farm_details(farm_id: int):
    """
    Gets the details of the farm along with the owner's name and contact information

    Args:
        farm_id (int): The farm's id
    """
    stmt = (
        db.select(
            Farm.farm_id,
            Farm.name,
            Farm.coordinate,
            Farm.address,
            Farm.tree_count,
            Farm.arabica_count,
            Farm.robusta_count,
            db.func.concat(User.first_name, " ",
                           User.last_name).label("owner_name"),
            User.email,
            User.phone_number,
        )
        .select_from(Farm)
        .join(User, User.user_id == Farm.farm_owner_id)
        .where(Farm.farm_id == farm_id)
    )

    row = db.session.execute(stmt).mappings().first()

    if row is None:
        return None

    return {
        "id": row["farm_id"],
        "name": row["name"],
        "coordinates": _parse_coordinate(row["coordinate"]),
        "address": row["address"],
        "tree_count": row["tree_count"],
        "arabica_count": row["arabica_count"],
        "robusta_count": row["robusta_count"],
        "owner_name": row["owner_name"],
        "email": row["email"],
        "phone_number": row["phone_number"],
    }


def list_all_farms() -> list[Farm]:
    """Every farm, for browsing without an account (read-only)."""
    return Farm.query.options(*_EAGER_LOAD).order_by(Farm.farm_id).all()


def get_any_farm(farm_id: int) -> Farm | None:
    """Any farm by id, for browsing without an account (read-only)."""
    return Farm.query.filter_by(farm_id=farm_id).options(*_EAGER_LOAD).first()


def get_owned_farm(farm_id: int, user_id: int) -> Farm | None:
    """A farm the user owns -- for anything that changes it or its records."""
    return Farm.query.filter_by(farm_id=farm_id, farm_owner_id=user_id).first()


def _resolve_roasters(emails: list[str] | None) -> list[User]:
    """The active coffee-roaster accounts behind a farm's Permissions emails.

    Raises UnknownRoasterError naming every email that doesn't match one, so the
    owner can fix them all at once (and never grants access to the wrong kind of
    account by typo -- farm owners and admins can't be added this way).
    """
    wanted: dict[str, str] = {}
    for raw in emails or []:
        email = raw.strip()
        if email:
            wanted.setdefault(email.lower(), email)
    if not wanted:
        return []

    found = User.query.filter(
        func.lower(User.email).in_(wanted),
        User.type == UserType.COFFEE_ROASTER,
        User.is_active.is_(True),
    ).all()
    missing = [original for lowered, original in wanted.items() if lowered not in {
        u.email.lower() for u in found}]
    if missing:
        raise UnknownRoasterError(missing)
    return found


def _apply_roasters(farm: Farm, roasters: list[User]) -> None:
    """Make the farm's view grants exactly `roasters`, logging who was added/removed."""
    current = {grant.user_id: grant for grant in farm.access_grants}
    wanted = {user.user_id: user for user in roasters}

    for user_id, user in wanted.items():
        if user_id not in current:
            db.session.add(FarmUser(farm_id=farm.farm_id,
                           user_id=user_id, permissions=FarmUser.VIEW))
            _log_access(farm, "Farm access granted",
                        f"{user.first_name} {user.last_name} can now view {farm.name}.")
            _notify_roaster(
                farm, user, f"Farm shared with you - {farm.name}", f"{_owner_name(farm)} shared {farm.name} with you.")
    for user_id, grant in current.items():
        if user_id not in wanted:
            who = grant.user
            db.session.delete(grant)
            _log_access(farm, "Farm access removed",
                        f"{who.first_name} {who.last_name} can no longer view {farm.name}.")
            _notify_roaster(
                farm, who, f"Farm access removed - {farm.name}", f"{farm.name} is no longer shared with you.")
    db.session.commit()
    db.session.refresh(farm)


def _owner_name(farm: Farm) -> str:
    owner = db.session.get(User, farm.farm_owner_id)
    return f"{owner.first_name} {owner.last_name}" if owner else "The owner"


def _notify_roaster(farm: Farm, roaster: User, title: str, description: str) -> None:
    """The roaster's own record of being given or losing a farm.

    The owner's "Farm access granted" entry names the roaster, so it must not
    reach anyone else the farm is shared with; this one is about, and only
    visible to, the roaster it concerns. It is what their notifications show
    (services/notification_service.py).
    """
    activity_log_service.record(
        user_id=roaster.user_id,
        farm_id=farm.farm_id,
        title=title,
        description=description,
        category="access",
    )


def _log_access(farm: Farm, title: str, description: str) -> None:
    activity_log_service.record(
        user_id=farm.farm_owner_id,
        farm_id=farm.farm_id,
        title=f"{title} - {farm.name}",
        description=description,
        category="farm",
    )


def update_farm(farm: Farm, **fields) -> Farm:
    roasters = _resolve_roasters(fields.pop(
        "permissions")) if "permissions" in fields else None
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
    if roasters is not None:
        _apply_roasters(farm, roasters)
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


def _parse_coordinate(raw: str | None) -> list[float] | None:
    if not raw:
        return None
    try:
        lat, lng = (float(v) for v in raw.split(","))
    except ValueError:
        return None  # In case of malformed value
    return [lng, lat]
