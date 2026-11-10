from datetime import date

from sqlalchemy import func
from sqlalchemy.orm import joinedload, selectinload

from app.extensions import db
from app.models import Farm, HarvestRecord, User, UserType
from app.services.tree_code_service import new_farm_code
from app.services import activity_log_service, dropbox_service

# Farm.to_dict() touches self.owner and self.trees (via dashboard_service)
# for every farm it serializes. Without this, each
# of those is a separate lazy-loaded query per farm (an N+1), invisible with
# a couple of test farms but scaling directly with real plantation data.
# Eager-loading them here turns listing N farms into a small constant number
# of queries instead of roughly 4xN.
_EAGER_LOAD = (
    joinedload(Farm.owner),
    selectinload(Farm.trees),
    selectinload(Farm.harvests),
)


def create_farm(owner_id: int, name: str, coordinates=None, **fields) -> Farm:
    farm = Farm(
        farm_owner_id=owner_id,
        name=name,
        code=new_farm_code(name),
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


def visible_to(user_id: int):
    """SQL condition for the farms a signed-in user may look at: their own
    (roasters browse every farm without an account). Anything that reads farm data (trees, harvests) filters on this so the
    rule lives in one place; anything that changes data uses get_owned_farm."""
    return Farm.farm_owner_id == user_id


def list_farms_for_user(user_id: int) -> list[Farm]:
    """The farms the user owns."""
    return (
        Farm.query.filter(visible_to(user_id))
        .options(*_EAGER_LOAD)
        .order_by(Farm.farm_id)
        .all()
    )


def get_farm_for_user(farm_id: int, user_id: int) -> Farm | None:
    """A farm the user owns -- for read routes."""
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
            Farm.code,
            Farm.coordinate,
            Farm.address,
            Farm.tree_count,
            Farm.arabica_count,
            Farm.robusta_count,
            Farm.varieties,
            Farm.processing_methods,
            db.func.concat(User.first_name, " ",
                           User.last_name).label("owner_name"),
            User.email,
            User.phone_number,
            User.show_contact,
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
        "code": row["code"],
        "coordinates": _parse_coordinate(row["coordinate"]),
        "address": row["address"],
        "tree_count": row["tree_count"],
        "arabica_count": row["arabica_count"],
        "robusta_count": row["robusta_count"],
        "varieties": row["varieties"] or [],
        "processing_methods": row["processing_methods"] or [],
        "owner_name": row["owner_name"],
        # Left out, not just hidden by the app, when the owner turned
        # "Show my email and phone number" off.
        "show_contact": bool(row["show_contact"]),
        "email": row["email"] if row["show_contact"] else None,
        "phone_number": row["phone_number"] if row["show_contact"] else None,
    }


def list_all_farms() -> list[Farm]:
    """Every farm, for browsing without an account (read-only).

    Only the owner is loaded with them: the list itself (Farm.to_guest_dict)
    needs no trees or harvests, the tree counts are SQL columns, and the
    harvest-month filter loads its harvests itself. Loading every farm's
    trees and harvests here made each guest visit read the whole database."""
    return Farm.query.options(joinedload(Farm.owner)).order_by(Farm.farm_id).all()


def filter_farms(
    farms: list[Farm],
    variety: str | None = None,
    municipality: str | None = None,
    harvest_month: int | None = None,
    today: date | None = None,
) -> list[Farm]:
    """The Coffee farms list's search and filters, all optional:
    - variety: "arabica"/"robusta" (trees of that type), or a variety the
      owner listed (e.g. "Typica"), any case;
    - municipality: text found in the farm's address;
    - harvest_month: 1-12, the month falls inside the estimated next harvest.
    Done in Python: a farm list is small, and the estimate isn't a column."""
    # Imported here: harvest_service (under the estimate) imports this module
    from app.services.harvest_estimate_service import estimate_next_harvest

    def matches_variety(farm: Farm) -> bool:
        wanted = variety.strip().lower()
        if wanted == "arabica":
            return farm.arabica_count > 0
        if wanted == "robusta":
            return farm.robusta_count > 0
        return any(wanted in name.lower() for name in farm.varieties or [])

    def harvests_by_farm(farm_ids: list[int]) -> dict[int, list[HarvestRecord]]:
        # One query for every farm still in the list, not one per farm
        grouped: dict[int, list[HarvestRecord]] = {farm_id: [] for farm_id in farm_ids}
        if farm_ids:
            for record in HarvestRecord.query.filter(HarvestRecord.farm_id.in_(farm_ids)):
                grouped[record.farm_id].append(record)
        return grouped

    def in_harvest_window(farm: Farm, harvests: list[HarvestRecord]) -> bool:
        estimate = estimate_next_harvest(harvests, today)
        if estimate["status"] != "estimated":
            return False
        start = date.fromisoformat(estimate["expected_start"])
        end = date.fromisoformat(estimate["expected_end"])
        month, last = (start.year, start.month), (end.year, end.month)
        while month <= last:
            if month[1] == harvest_month:
                return True
            month = (month[0] + month[1] // 12, month[1] % 12 + 1)
        return False

    if variety and variety.strip():
        farms = [farm for farm in farms if matches_variety(farm)]
    if municipality and municipality.strip():
        place = municipality.strip().lower()
        farms = [farm for farm in farms if place in (farm.address or "").lower()]
    if harvest_month:
        harvests = harvests_by_farm([farm.farm_id for farm in farms])
        farms = [farm for farm in farms if in_harvest_window(farm, harvests[farm.farm_id])]
    return farms


def get_any_farm(farm_id: int) -> Farm | None:
    """Any farm by id, for browsing without an account (read-only)."""
    return Farm.query.filter_by(farm_id=farm_id).options(*_EAGER_LOAD).first()


def get_owned_farm(farm_id: int, user_id: int) -> Farm | None:
    """A farm the user owns -- for anything that changes it or its records."""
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
    owner_id, name, farm_id = farm.farm_owner_id, farm.name, farm.farm_id
    # Its trees and harvests go with it (see the cascade on Farm's relationships).
    db.session.delete(farm)
    db.session.commit()
    # Every photo of the farm's trees lives in its folder, so the folder goes
    # too (best effort, after the commit: storage never blocks a delete)
    dropbox_service.delete_quietly([dropbox_service.folder_for_farm(farm_id)])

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
