from datetime import date

from app.extensions import db
from app.models import Farm, HarvestRecord

# No vocabulary table exists for these -- served as fixed lists rather than
# hard-coded in the frontend, matching the shape of HarvestOptionsDto, so a
# grade or method can be added here later without a frontend release.
UNITS = ["kg", "lbs", "sacks"]
QUALITY_GRADES = ["Grade A", "Grade B", "Grade C"]
HARVEST_METHODS = ["Hand-picked", "Strip-picked", "Mechanical"]


def create_harvest(
    farm_id: int,
    harvest_date: date,
    quantity: float,
    unit: str,
    quality_grade: str,
    harvest_method: str,
    notes: str = "",
) -> HarvestRecord:
    harvest = HarvestRecord(
        farm_id=farm_id,
        harvest_date=harvest_date,
        raw_yield=quantity,
        unit=unit,
        quality_grade=quality_grade,
        harvest_method=harvest_method,
        notes=notes,
        date_created=date.today(),
    )
    db.session.add(harvest)
    db.session.commit()
    return harvest


def list_harvests_for_user(user_id: int) -> list[HarvestRecord]:
    # Ownership only, same as list_farms_for_user -- roaster/shared access
    # via farm_user isn't wired into listing anywhere yet.
    return (
        HarvestRecord.query.join(Farm, HarvestRecord.farm_id == Farm.farm_id)
        .filter(Farm.farm_owner_id == user_id)
        .order_by(HarvestRecord.harvest_date.desc())
        .all()
    )


def get_harvest_for_user(harvest_id: int, user_id: int) -> HarvestRecord | None:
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
    return harvest
