from datetime import date
from math import atan2, cos, radians, sin, sqrt

from sqlalchemy import case, func

from app.extensions import db
from app.models import Farm, HarvestRecord
from app.services import activity_log_service
from app.services.farm_service import visible_to
from app.services.latest_edit import as_utc_naive, is_older_than_record

# No vocabulary table exists for these -- served as fixed lists rather than
# hard-coded in the frontend, matching the shape of HarvestOptionsDto, so a
# grade or method can be added here later without a frontend release.
UNITS = ["kg", "lbs", "sacks"]
QUALITY_GRADES = ["Grade A", "Grade B", "Grade C"]
HARVEST_METHODS = ["Hand-picked", "Strip-picked", "Mechanical"]

# How much of each unit is a kilogram, for the per-farm yield totals. A sack
# is the standard 60 kg coffee sack -- an assumption, not something the
# thesis specifies, so revisit if the plantation weighs its harvests otherwise.
KG_PER_UNIT = {"kg": 1.0, "lbs": 0.45359237, "sacks": 60.0}

# How many recent records the Harvest tab's summary lists
SUMMARY_LENGTH = 5


def _log(harvest: HarvestRecord, title: str) -> None:
    activity_log_service.record(
        user_id=harvest.farm.farm_owner_id,
        farm_id=harvest.farm_id,
        title=title,
        description=f"{float(harvest.raw_yield):g} {harvest.unit} recorded against {harvest.farm.name}.",
        category="record",
    )


def create_harvest(
    farm_id: int,
    harvest_date: date,
    quantity: float,
    harvest_time=None,
    arabica_kg: float | None = None,
    robusta_kg: float | None = None,
    unit: str = "kg",
    quality_grade: str | None = None,
    harvest_method: str | None = None,
    notes: str = "",
) -> HarvestRecord:
    harvest = HarvestRecord(
        farm_id=farm_id,
        harvest_date=harvest_date,
        harvest_time=harvest_time,
        arabica_kg=arabica_kg,
        robusta_kg=robusta_kg,
        raw_yield=quantity,
        unit=unit,
        quality_grade=quality_grade,
        harvest_method=harvest_method,
        notes=notes,
        date_created=date.today(),
        edited_at=as_utc_naive(None),
    )
    db.session.add(harvest)
    db.session.commit()

    _log(harvest, f"Harvest logged - {quantity:g} {unit}")
    return harvest


def list_harvests_for_user(user_id: int) -> list[HarvestRecord]:
    """Harvests on farms the user owns or has been granted access to -- a
    roaster's view of a farm includes its volume/date/grade (thesis 3.1)."""
    return (
        HarvestRecord.query.join(Farm, HarvestRecord.farm_id == Farm.farm_id)
        .filter(visible_to(user_id))
        .order_by(HarvestRecord.harvest_date.desc(), HarvestRecord.harvest_rec_id.desc())
        .all()
    )


def get_harvest_for_user(harvest_id: int, user_id: int) -> HarvestRecord | None:
    """A harvest the user may look at (owned or granted) -- for read routes."""
    return (
        HarvestRecord.query.join(Farm, HarvestRecord.farm_id == Farm.farm_id)
        .filter(HarvestRecord.harvest_rec_id == harvest_id, visible_to(user_id))
        .first()
    )


def get_owned_harvest(harvest_id: int, user_id: int) -> HarvestRecord | None:
    """A harvest on a farm the user owns -- for anything that edits it."""
    return (
        HarvestRecord.query.join(Farm, HarvestRecord.farm_id == Farm.farm_id)
        .filter(HarvestRecord.harvest_rec_id == harvest_id, Farm.farm_owner_id == user_id)
        .first()
    )


def update_harvest(harvest: HarvestRecord, edited_at=None, **fields) -> HarvestRecord:
    # Latest edit wins; see coffee_tree_service.update_tree
    if is_older_than_record(edited_at, harvest.edited_at):
        return harvest
    harvest.edited_at = as_utc_naive(edited_at)
    if "quantity" in fields:
        harvest.raw_yield = fields.pop("quantity")
    for key, value in fields.items():
        setattr(harvest, key, value)
    db.session.commit()

    _log(harvest, "Harvest record updated")
    return harvest


def delete_harvest(harvest: HarvestRecord) -> None:
    """For a record logged by mistake (a typo would otherwise skew the
    estimate for good). The estimate is worked out from the records each
    time, so it follows on its own."""
    owner_id, farm_id = harvest.farm.farm_owner_id, harvest.farm_id
    description = f"{float(harvest.raw_yield or 0):g} {harvest.unit} from {harvest.farm.name} was deleted."
    db.session.delete(harvest)
    db.session.commit()

    activity_log_service.record(
        user_id=owner_id,
        farm_id=farm_id,
        title="Harvest record removed",
        description=description,
        category="record",
    )


def total_yield_kg(user_id: int) -> float:
    """Grand total across every farm visible to the user, in kilograms -- the
    Dashboard's "Total Yield" tile (thesis Figure 8). Same unit-conversion
    approach as `_yields_by_farm`, just without the GROUP BY."""
    unit_to_kg = case(
        *[(HarvestRecord.unit == unit, factor) for unit, factor in KG_PER_UNIT.items()],
        else_=1.0,
    )
    total = (
        db.session.query(func.sum(func.coalesce(HarvestRecord.raw_yield, 0) * unit_to_kg))
        .join(Farm, HarvestRecord.farm_id == Farm.farm_id)
        .filter(visible_to(user_id))
        .scalar()
    )
    return round(float(total or 0), 2)


def _yields_by_farm(user_id: int) -> list[dict]:
    """Total yield per farm, in kilograms -- summed in SQL (GROUP BY farm,
    converting each row's unit to kg with a CASE) instead of pulling every
    harvest row for the user into Python and adding them up by hand. Only
    matters once a farm has accumulated many harvest rows; today's scale
    (a handful per farm) wouldn't have shown a difference either way."""
    unit_to_kg = case(
        *[(HarvestRecord.unit == unit, factor) for unit, factor in KG_PER_UNIT.items()],
        else_=1.0,
    )
    total_kg = func.sum(func.coalesce(HarvestRecord.raw_yield, 0) * unit_to_kg)
    rows = (
        db.session.query(HarvestRecord.farm_id, Farm.name, total_kg.label("total_kg"))
        .join(Farm, HarvestRecord.farm_id == Farm.farm_id)
        .filter(visible_to(user_id))
        .group_by(HarvestRecord.farm_id, Farm.name)
        .order_by(total_kg.desc())
        .all()
    )
    return [
        {"farm_id": farm_id, "farm_name": farm_name, "total_kg": round(float(total or 0), 2)}
        for farm_id, farm_name, total in rows
    ]


_EARTH_RADIUS_KM = 6371.0
# How close another farm has to be to count as "nearby" (thesis Figure 18).
# Not specified anywhere -- a proof-of-concept radius, picked to plausibly
# cover other farms in the same part of the Cordillera. Revisit with the
# adviser once there's real multi-farm data to tune it against.
_NEARBY_RADIUS_KM = 25.0


def _haversine_km(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat1, lng1, lat2, lng2 = radians(a[0]), radians(a[1]), radians(b[0]), radians(b[1])
    h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lng2 - lng1) / 2) ** 2
    return 2 * _EARTH_RADIUS_KM * atan2(sqrt(h), sqrt(1 - h))


def _parse_coordinate(coordinate: str | None) -> tuple[float, float] | None:
    if not coordinate:
        return None
    lat, lng = coordinate.split(",")
    return float(lat), float(lng)


def _total_kg_by_farm_id(farm_ids: list[int]) -> dict[int, float]:
    """Each farm's total yield in kg, for exactly the ids asked for. A farm
    with no harvest rows is simply absent here -- callers that need it counted
    as zero (an honest average across farms that haven't logged anything yet)
    do that themselves rather than this defaulting it for every caller."""
    if not farm_ids:
        return {}
    unit_to_kg = case(
        *[(HarvestRecord.unit == unit, factor) for unit, factor in KG_PER_UNIT.items()],
        else_=1.0,
    )
    rows = (
        db.session.query(HarvestRecord.farm_id, func.sum(func.coalesce(HarvestRecord.raw_yield, 0) * unit_to_kg))
        .filter(HarvestRecord.farm_id.in_(farm_ids))
        .group_by(HarvestRecord.farm_id)
        .all()
    )
    return {farm_id: float(total or 0) for farm_id, total in rows}


def _average_other_farm_yield_kg(user_id: int) -> float | None:
    """Mean total yield (kg) across every farm this user does not own -- the
    "average farm" benchmark (thesis Figure 18). None when no other farm
    exists yet, rather than a zero that would misleadingly read as "this
    plantation produces nothing.\""""
    other_farm_ids = [
        farm_id for (farm_id,) in db.session.query(Farm.farm_id).filter(Farm.farm_owner_id != user_id).all()
    ]
    if not other_farm_ids:
        return None
    totals = _total_kg_by_farm_id(other_farm_ids)
    # A farm absent from `totals` has logged no harvests yet -- that is a real
    # zero for this average, not a farm to leave out of it.
    average = sum(totals.get(farm_id, 0.0) for farm_id in other_farm_ids) / len(other_farm_ids)
    return round(average, 2)


def _nearby_farms_average_yield_kg(user_id: int) -> tuple[float | None, int]:
    """Mean total yield (kg) across other owners' farms within
    _NEARBY_RADIUS_KM of any farm this user owns -- the "nearby farms"
    benchmark (thesis Figure 18). A coffee roaster owns no farm to measure
    from, and a farm with no coordinate pinned can't be placed either, so both
    return (None, 0) rather than a benchmark with nothing behind it -- a real
    limitation of this proof of concept, not a bug."""
    own_points = [
        point
        for point in (
            _parse_coordinate(coordinate)
            for (coordinate,) in db.session.query(Farm.coordinate).filter(Farm.farm_owner_id == user_id).all()
        )
        if point
    ]
    if not own_points:
        return None, 0

    others = db.session.query(Farm.farm_id, Farm.coordinate).filter(Farm.farm_owner_id != user_id).all()
    nearby_ids = [
        farm_id
        for farm_id, coordinate in others
        if (point := _parse_coordinate(coordinate))
        and any(_haversine_km(mine, point) <= _NEARBY_RADIUS_KM for mine in own_points)
    ]
    if not nearby_ids:
        return None, 0

    totals = _total_kg_by_farm_id(nearby_ids)
    average = sum(totals.get(farm_id, 0.0) for farm_id in nearby_ids) / len(nearby_ids)
    return round(average, 2), len(nearby_ids)


def overview_for_user(user_id: int) -> dict:
    """Shape of FarmOverviewDto: total yield per farm plus the latest records."""
    recent = (
        HarvestRecord.query.join(Farm, HarvestRecord.farm_id == Farm.farm_id)
        .filter(visible_to(user_id))
        .order_by(HarvestRecord.harvest_date.desc(), HarvestRecord.harvest_rec_id.desc())
        .limit(SUMMARY_LENGTH)
        .all()
    )
    summary = [
        {
            "summary_id": harvest.harvest_rec_id,
            "period_label": harvest.harvest_date.strftime("%b %d, %Y") if harvest.harvest_date else "",
            "quality_grade": harvest.quality_grade,
            "harvest_method": harvest.harvest_method,
            "quantity": float(harvest.raw_yield or 0),
            "unit": harvest.unit,
        }
        for harvest in recent
    ]

    nearby_kg, nearby_count = _nearby_farms_average_yield_kg(user_id)
    return {
        "yields": _yields_by_farm(user_id),
        "summary": summary,
        "benchmark": {
            "average_farm_kg": _average_other_farm_yield_kg(user_id),
            "nearby_farms_kg": nearby_kg,
            "nearby_farms_count": nearby_count,
        },
    }
