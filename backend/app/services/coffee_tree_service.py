from datetime import date

from app.extensions import db
from app.models import CoffeeTree, Farm
from app.services import activity_log_service


def create_tree(farm_id: int, name: str, type: str, date_planted: date, lat: float, lng: float) -> CoffeeTree:
    tree = CoffeeTree(
        farm_id=farm_id,
        name=name,
        type=type,
        date_planted=date_planted,
        coordinate=f"{lat},{lng}",
    )
    db.session.add(tree)
    db.session.commit()

    farm = db.session.get(Farm, farm_id)
    activity_log_service.record(
        user_id=farm.farm_owner_id,
        farm_id=farm_id,
        title=f"New plant added - {name}",
        description=f"A new {type} tree was documented on {farm.name}.",
        category="tree",
    )
    return tree


def list_trees_for_farm(farm_id: int) -> list[CoffeeTree]:
    return CoffeeTree.query.filter_by(farm_id=farm_id).all()
