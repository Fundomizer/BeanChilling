from app.extensions import db
from app.models.farm import Farm
from app.models.user import User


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
