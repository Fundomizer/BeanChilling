from app.extensions import db
from app.models.farm import Farm
from app.models.user import User
from app.models.coffee_tree import CoffeeTree, variety_letter
from app.exceptions.farm_exceptions import FarmNotFoundError
from app.models.harvest_record import HarvestRecord
from app.services.dropbox_service import temporary_link
import json


def _as_json(value):
    """A JSON column comes back parsed; a text column holding JSON comes back as a string. Handle both."""
    if isinstance(value, str):
        try:
            return json.loads(value)
        except ValueError:
            return value
    return value


def _iso(value):
    return value.isoformat() if value else None


def _to_float(value):
    # Numeric columns come back as Decimal
    return float(value) if value is not None else None


def _parse_coordinate(raw: str | None) -> list[float] | None:
    if not raw:
        return None
    try:
        lat, lng = (float(v) for v in raw.split(","))
    except ValueError:
        return None  # In case of malformed value
    return [lng, lat]


def get_farms() -> list[dict]:
    stmt = (
        db.select(
            Farm.farm_id,
            Farm.name,
            Farm.coordinate,
            Farm.address,
            User.user_id,
            db.func.concat(User.first_name, " ",
                           User.last_name).label("owner"),
            Farm.tree_count,
        )
        .select_from(Farm)
        .outerjoin(User, User.user_id == Farm.farm_owner_id)
        .order_by(Farm.name)
    )

    rows = db.session.execute(stmt).mappings().all()

    return [
        {
            "farm_id": row["farm_id"],
            "name": row["name"],
            "address": row["address"] or "",
            "owner_id": row["user_id"],
            "owner": row["owner"],
            "tree_count": row["tree_count"],
            "coordinates": _parse_coordinate(row["coordinate"]),
        }
        for row in rows
    ]


def _display_id(farm_code, coffee_type, tree_number):
    # Same code the app shows, e.g. "SCP-01-A001" (CoffeeTree.display_id).
    if tree_number is None or not farm_code:
        return None
    return f"{farm_code}-{variety_letter(coffee_type)}{tree_number:03d}"


def get_farm_trees(farm_id: int) -> list[dict]:
    """Every tree profile on a farm for the admin panel (paper Table 8,
    Objective 6). Raises FarmNotFoundError for a missing farm."""
    farm_code = db.session.execute(
        db.select(Farm.code).where(Farm.farm_id == farm_id)
    ).first()
    if farm_code is None:
        raise FarmNotFoundError(farm_id)
    farm_code = farm_code[0]

    stmt = (
        db.select(
            CoffeeTree.tree_id,
            CoffeeTree.date_documented,
            CoffeeTree.address,
            CoffeeTree.notes,
            CoffeeTree.tree_number,
            CoffeeTree.name,
            CoffeeTree.date_planted,
            CoffeeTree.age,
            CoffeeTree.type,
            CoffeeTree.coordinate,
            CoffeeTree.leaf_attributes,
            CoffeeTree.leaf_photo_path,
            CoffeeTree.tree_photo_path
        )
        .where(CoffeeTree.farm_id == farm_id)
        .order_by(CoffeeTree.tree_id)
    )

    rows = db.session.execute(stmt).mappings().all()

    return [
        {
            "tree_id": row["tree_id"],
            "tree_number": row["tree_number"],
            "display_id": _display_id(farm_code, row["type"], row["tree_number"]),
            "qr_code": f"TREE-{row['tree_id']}",
            "date_documented": _iso(row["date_documented"]),
            "address": row["address"],
            "notes": row["notes"],
            "name": row["name"],
            "date_planted": _iso(row["date_planted"]),
            "age": row["age"],
            "type": row["type"],
            "coordinates": _parse_coordinate(row["coordinate"]),
            "leaf_attributes": _as_json(row["leaf_attributes"]) or [],
            "leaf_photo_path": (
                temporary_link(row["leaf_photo_path"])
                if row["leaf_photo_path"] else None
            ),
            "tree_photo_path": (
                temporary_link(row["tree_photo_path"])
                if row["tree_photo_path"] else None
            ),
        }
        for row in rows
    ]


def get_farm_details(farm_id: int) -> dict:
    stmt = db.select(
        Farm.farm_id,
        Farm.name,
        Farm.address,
        Farm.farming_practices,
        Farm.coordinate,
        Farm.boundary,
        Farm.varieties,
        Farm.processing_methods,
        # Not in your SQL, but the page header shows area and tree count:
        Farm.size,
        Farm.tree_count,
    ).where(Farm.farm_id == farm_id)

    row = db.session.execute(stmt).mappings().first()
    if row is None:
        raise FarmNotFoundError(farm_id)

    return {
        "farm_id": row["farm_id"],
        "name": row["name"],
        "address": row["address"] or "",
        "farming_practices": row["farming_practices"] or "",
        "coordinates": _parse_coordinate(row["coordinate"]),
        "boundary": _as_json(row["boundary"]),
        "varieties": _as_json(row["varieties"]) or [],
        "processing_methods": _as_json(row["processing_methods"]) or [],
        "size": _to_float(row["size"]),
        "tree_count": row["tree_count"],
    }


def get_farm_harvests(farm_id: int) -> list[dict]:
    stmt = (
        db.select(
            HarvestRecord.harvest_rec_id,
            HarvestRecord.raw_yield,
            HarvestRecord.unit,
            HarvestRecord.harvest_date,
            HarvestRecord.notes,
        )
        .where(HarvestRecord.farm_id == farm_id)
        .order_by(HarvestRecord.harvest_date.desc(), HarvestRecord.harvest_rec_id.desc())
    )

    rows = db.session.execute(stmt).mappings().all()

    return [
        {
            "harvest_id": row["harvest_rec_id"],
            "raw_yield": _to_float(row["raw_yield"]),
            "unit": row["unit"],
            "harvest_date": _iso(row["harvest_date"]),
            "notes": row["notes"]
        }
        for row in rows
    ]
