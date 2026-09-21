from datetime import date

from app.extensions import db
from app.models import CoffeeTree, Farm
from app.services import activity_log_service
from app.services.farm_service import visible_to


def create_tree(
    farm_id: int,
    name: str,
    type: str,
    date_planted: date,
    lat: float,
    lng: float,
    tree_photo_path: str | None = None,
    leaf_photo_path: str | None = None,
) -> CoffeeTree:
    tree = CoffeeTree(
        farm_id=farm_id,
        name=name,
        type=type,
        date_planted=date_planted,
        coordinate=f"{lat},{lng}",
        tree_photo_path=tree_photo_path,
        leaf_photo_path=leaf_photo_path,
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


def get_tree_for_user(tree_id: int, user_id: int) -> CoffeeTree | None:
    """A tree on a farm the user owns or has been granted access to."""
    return (
        CoffeeTree.query.join(Farm, CoffeeTree.farm_id == Farm.farm_id)
        .filter(CoffeeTree.tree_id == tree_id, visible_to(user_id))
        .first()
    )
