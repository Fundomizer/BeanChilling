from datetime import date

from sqlalchemy import case, func

from app.extensions import db
from app.models import Farm, HarvestRecord
from app.services import activity_log_service
from app.services.farm_service import visible_to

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
    unit: str,
    quality_grade: str,
    harvest_method: str,
    selling_price: float | None = None,
    notes: str = "",
) -> HarvestRecord:
    harvest = HarvestRecord(
        farm_id=farm_id,
        harvest_date=harvest_date,
        raw_yield=quantity,
        unit=unit,
        quality_grade=quality_grade,
        harvest_method=harvest_method,
        selling_price=selling_price,
        notes=notes,
        date_created=date.today(),
    )
    db.session.add(harvest)
    db.session.commit()

    _log(harvest, f"Harvest logged - {quantity:g}{unit}")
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


def update_harvest(harvest: HarvestRecord, **fields) -> HarvestRecord:
    if "quantity" in fields:
        harvest.raw_yield = fields.pop("quantity")
    for key, value in fields.items():
        setattr(harvest, key, value)
    db.session.commit()

    _log(harvest, "Harvest record updated")
    return harvest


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

    return {"yields": _yields_by_farm(user_id), "summary": summary}
