from datetime import date

from app.extensions import db
from app.models import CoffeeTree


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
    return tree


def list_trees_for_farm(farm_id: int) -> list[CoffeeTree]:
    return CoffeeTree.query.filter_by(farm_id=farm_id).all()
