from datetime import date

from app.extensions import db
from app.models import CoffeeTree, Farm
from app.models.coffee_tree import LEAF_ATTRIBUTES
from app.services import activity_log_service
from app.services.farm_service import visible_to


def create_tree(
    farm_id: int,
    name: str,
    type: str,
    date_planted: date,
    lat: float,
    lng: float,
    address: str | None = None,
    tree_photo_path: str | None = None,
    leaf_photo_path: str | None = None,
    leaf_attributes: list[str] | None = None,
) -> CoffeeTree:
    tree = CoffeeTree(
        farm_id=farm_id,
        name=name,
        type=type,
        date_planted=date_planted,
        date_documented=date.today(),
        coordinate=f"{lat},{lng}",
        address=address,
        tree_photo_path=tree_photo_path,
        leaf_photo_path=leaf_photo_path,
        # Kept in LEAF_ATTRIBUTES order with duplicates dropped, so the same
        # ticks always read the same
        leaf_attributes=_ordered_attributes(leaf_attributes),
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


def _ordered_attributes(attributes: list[str] | None) -> list[str]:
    ticked = set(attributes or [])
    return [attribute for attribute in LEAF_ATTRIBUTES if attribute in ticked]


def list_trees_for_farm(farm_id: int) -> list[CoffeeTree]:
    return CoffeeTree.query.filter_by(farm_id=farm_id).all()


def get_tree_for_user(tree_id: int, user_id: int) -> CoffeeTree | None:
    """A tree on a farm the user owns or has been granted access to."""
    return (
        CoffeeTree.query.join(Farm, CoffeeTree.farm_id == Farm.farm_id)
        .filter(CoffeeTree.tree_id == tree_id, visible_to(user_id))
        .first()
    )


def get_owned_tree(farm_id: int, tree_id: int, user_id: int) -> CoffeeTree | None:
    """A tree on a farm the user owns -- for anything that edits or deletes it."""
    return (
        CoffeeTree.query.join(Farm, CoffeeTree.farm_id == Farm.farm_id)
        .filter(
            CoffeeTree.tree_id == tree_id,
            CoffeeTree.farm_id == farm_id,
            Farm.farm_owner_id == user_id,
        )
        .first()
    )


def update_tree(tree: CoffeeTree, lat: float | None = None, lng: float | None = None, **fields) -> CoffeeTree:
    if lat is not None or lng is not None:
        # Both arrive together from CoffeeTreeWriteSchema (lat/lng, not a
        # combined pair), so an edit that moves the pin always sends both.
        tree.coordinate = f"{lat},{lng}"
    if "leaf_attributes" in fields:
        fields["leaf_attributes"] = _ordered_attributes(fields["leaf_attributes"])
    for key, value in fields.items():
        setattr(tree, key, value)
    db.session.commit()

    activity_log_service.record(
        user_id=tree.farm.farm_owner_id,
        farm_id=tree.farm_id,
        title=f"Plant updated - {tree.name}",
        description=f"{tree.name}'s profile was edited.",
        category="tree",
    )
    return tree


def delete_tree(tree: CoffeeTree) -> None:
    farm_id, name, owner_id = tree.farm_id, tree.name, tree.farm.farm_owner_id
    db.session.delete(tree)
    db.session.commit()

    activity_log_service.record(
        user_id=owner_id,
        farm_id=farm_id,
        title=f"Plant removed - {name}",
        description=f"{name} was deleted from the farm.",
        category="tree",
    )
