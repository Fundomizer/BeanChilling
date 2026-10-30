"""The short codes people read: a farm's code ("SCP-01") and a tree's number
within its farm. The QR tag keeps carrying the internal tree id, so none of
this changes what is printed on a tag."""
import re

from app.extensions import db
from app.models import Farm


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


def take_tree_number(farm_id: int) -> int:
    """Gives out the farm's next tree number and moves the counter on. Locks the
    farm row so two trees saved at the same moment cannot get the same number."""
    farm = db.session.query(Farm).filter(Farm.farm_id == farm_id).with_for_update().one()
    number = farm.next_tree_number or 1
    farm.next_tree_number = number + 1
    return number
