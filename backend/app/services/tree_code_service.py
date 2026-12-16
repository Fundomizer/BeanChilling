"""The short codes people read: a farm's code ("SCP-01") and a tree's number
among the trees of its variety on its farm. The QR tag keeps carrying the internal tree id, so none of
this changes what is printed on a tag."""
import re

from app.extensions import db
from app.models import CoffeeTree, Farm


def _initials(name: str) -> str:
    """"SAMCIS Coffee Plantation" -> "SCP"; falls back to "FARM" for a name with no letters."""
    words = re.findall(r"[A-Za-z0-9]+", name)
    letters = "".join(word[0] for word in words).upper()
    return letters[:6] or "FARM"


def new_farm_code(name: str) -> str:
    """The first free "<initials>-NN": SCP-01, then SCP-02 for another farm with the same initials."""
    prefix = _initials(name)
    taken = {code for (code,) in db.session.query(Farm.code).filter(Farm.code.like(f"{prefix}-%")).all()}
    number = 1
    while f"{prefix}-{number:02d}" in taken:
        number += 1
    return f"{prefix}-{number:02d}"


def take_tree_number(farm_id: int, coffee_type: str | None) -> int:
    """Gives out the farm's next number for this variety and moves that counter
    on: Arabica and Robusta count separately (A1, A2... and R1, R2...). Locks
    the farm row so two trees saved at the same moment cannot get the same number."""
    farm = db.session.query(Farm).filter(Farm.farm_id == farm_id).with_for_update().one()
    if coffee_type == "robusta":
        number = farm.next_robusta_number or 1
        farm.next_robusta_number = number + 1
    else:
        number = farm.next_arabica_number or 1
        farm.next_arabica_number = number + 1
    return number


def can_take_back(farm_id: int, coffee_type: str | None, number: int, tree_id: int) -> bool:
    """Whether a tree may have `number` back in this variety's count (Undo
    after confirming the other variety): the number was given out before and
    no other tree on the farm holds it now."""

    farm = db.session.get(Farm, farm_id)
    issued_up_to = (farm.next_robusta_number if coffee_type == "robusta" else farm.next_arabica_number) or 1
    if number >= issued_up_to:
        return False
    held = (
        CoffeeTree.query.filter(
            CoffeeTree.farm_id == farm_id,
            CoffeeTree.tree_id != tree_id,
            CoffeeTree.tree_number == number,
            (CoffeeTree.type == "robusta") if coffee_type == "robusta" else (CoffeeTree.type != "robusta"),
        ).first()
    )
    return held is None
