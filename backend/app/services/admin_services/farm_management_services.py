from app.extensions import db
from app.models.coffee_tree import CoffeeTree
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


def get_farm_trees(farm_id: int) -> dict | None:
    """One farm with every tree profile on it, for the admin panel (paper
    Table 8 and Objective 6: an administrator views all farms and all tree
    profiles without restriction). The same tree fields the owner sees.
    None when the farm doesn't exist."""
    farm = db.session.get(Farm, farm_id)
    if farm is None:
        return None
    owner = db.session.get(User, farm.farm_owner_id) if farm.farm_owner_id else None
    trees = (
        CoffeeTree.query.filter_by(farm_id=farm_id)
        .order_by(CoffeeTree.type, CoffeeTree.tree_number, CoffeeTree.tree_id)
        .all()
    )
    return {
        "farm": {
            "farm_id": farm.farm_id,
            "name": farm.name,
            "code": farm.code,
            "address": farm.address or "",
            "owner_id": farm.farm_owner_id,
            "owner": f"{owner.first_name} {owner.last_name}" if owner else None,
            "coordinates": _parse_coordinate(farm.coordinate),
        },
        "trees": [tree.to_dict() for tree in trees],
    }
