from datetime import date, datetime, timezone

from app.extensions import db
from app.models import CoffeeTree, Farm
from app.models.coffee_tree import LEAF_ATTRIBUTES
from app.services import activity_log_service, dropbox_service
from app.services.farm_service import visible_to
from app.services.latest_edit import as_utc_naive, is_older_than_record
from app.services.tree_code_service import can_take_back, take_tree_number


def create_tree(
    farm_id: int,
    type: str,
    date_planted: date,
    lat: float,
    lng: float,
    address: str | None = None,
    tree_photo_path: str | None = None,
    leaf_photo_path: str | None = None,
    leaf_attributes: list[str] | None = None,
    name: str | None = None,
    date_documented: date | None = None,
    **traits,
) -> CoffeeTree:
    # `traits`: the optional measurements (height_cm, vigor, notes...) the
    # schema lets through; see CoffeeTree.
    tree = CoffeeTree(
        farm_id=farm_id,
        # Blank means "no name": the tree is then called by its code
        name=name or None,
        type=type,
        date_planted=date_planted,
        date_documented=date_documented or date.today(),
        coordinate=f"{lat},{lng}",
        address=address,
        tree_photo_path=tree_photo_path,
        leaf_photo_path=leaf_photo_path,
        # Kept in LEAF_ATTRIBUTES order with duplicates dropped, so the same
        # ticks always read the same
        leaf_attributes=_ordered_attributes(leaf_attributes),
        tree_number=take_tree_number(farm_id, type),
        edited_at=as_utc_naive(None),
        **traits,
    )
    db.session.add(tree)
    db.session.commit()

    farm = db.session.get(Farm, farm_id)
    activity_log_service.record(
        user_id=farm.farm_owner_id,
        farm_id=farm_id,
        title=f"New tree added - {tree.label}",  # the app says "tree" everywhere (QA 2026-11-09, U11)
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


def update_tree(
    tree: CoffeeTree, lat: float | None = None, lng: float | None = None, edited_at=None, **fields
) -> CoffeeTree:
    # Latest edit wins: an edit made before the record's last change is
    # dropped and the newer record returned, with no error (latest_edit.py).
    if is_older_than_record(edited_at, tree.edited_at):
        return tree
    tree.edited_at = as_utc_naive(edited_at)
    if lat is not None or lng is not None:
        # Both arrive together from CoffeeTreeWriteSchema (lat/lng, not a
        # combined pair), so an edit that moves the pin always sends both.
        tree.coordinate = f"{lat},{lng}"
    if "name" in fields:
        fields["name"] = fields["name"] or None
    if "leaf_attributes" in fields:
        fields["leaf_attributes"] = _ordered_attributes(fields["leaf_attributes"])
    wanted_number = fields.pop("tree_number", None)
    if "type" in fields and fields["type"] != tree.type and tree.tree_number is not None:
        # The number belongs to the variety's count, so a tree whose variety is
        # corrected joins the end of the other count (A2 becomes R4, say). The
        # QR tag carries the internal id, so printed tags still work. Undo
        # after a confirm asks for the old number back, which it gets when no
        # other tree has it.
        if wanted_number and can_take_back(tree.farm_id, fields["type"], wanted_number, tree.tree_id):
            tree.tree_number = wanted_number
        else:
            tree.tree_number = take_tree_number(tree.farm_id, fields["type"])
    just_confirmed = fields.get("variety_confirmed") is True and not tree.variety_confirmed
    if "variety_confirmed" in fields:
        tree.variety_confirmed_at = (
            datetime.now(timezone.utc).replace(tzinfo=None) if fields["variety_confirmed"] else None
        )
    for key, value in fields.items():
        setattr(tree, key, value)
    db.session.commit()

    if just_confirmed:
        title, description = (
            f"Variety confirmed - {tree.label}",
            f"{tree.label} was confirmed as {tree.type}.",
        )
    else:
        title, description = f"Plant updated - {tree.label}", f"{tree.label}'s profile was edited."
    activity_log_service.record(
        user_id=tree.farm.farm_owner_id,
        farm_id=tree.farm_id,
        title=title,
        description=description,
        category="tree",
    )
    return tree


def delete_tree(tree: CoffeeTree) -> None:
    farm_id, name, owner_id = tree.farm_id, tree.label, tree.farm.farm_owner_id
    photos = [tree.tree_photo_path, tree.leaf_photo_path]
    db.session.delete(tree)
    db.session.commit()
    # After the commit, and best effort: a storage hiccup never blocks a delete
    dropbox_service.delete_quietly(photos)

    activity_log_service.record(
        user_id=owner_id,
        farm_id=farm_id,
        title=f"Plant removed - {name}",
        description=f"{name} was deleted from the farm.",
        category="tree",
    )
