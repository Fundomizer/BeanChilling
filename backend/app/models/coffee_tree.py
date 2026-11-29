import hashlib
from datetime import date

from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


# What a farmer can tick about the leaf they photographed: the visible traits
# that tell Arabica and Robusta apart, plus whether the leaf looks unhealthy.
# frontend/src/constants/leafAttributes.ts carries the matching labels.
LEAF_ATTRIBUTES = (
    "glossy_surface",
    "wavy_edges",
    "pointed_tip",
    "prominent_veins",
    "dark_green",
    "large_leaf",
    "spots_or_discoloration",
)


VIGOR_LEVELS = ("low", "medium", "high")


def variety_letter(coffee_type: str | None) -> str:
    """"R" for Robusta, "A" for Arabica (and anything else), as on the map pins."""
    return "R" if coffee_type == "robusta" else "A"


def _pluralize(count: int, unit: str) -> str:
    return f"{count} {unit}" if count == 1 else f"{count} {unit}s"


def _format_age(planted: date | None) -> str:
    if planted is None:
        return "unknown"
    months = max((date.today().year - planted.year) * 12 + (date.today().month - planted.month), 0)
    if months < 12:
        return _pluralize(months, "month")
    years, remainder = divmod(months, 12)
    return f"{_pluralize(years, 'year')}, {_pluralize(remainder, 'month')}" if remainder else _pluralize(years, "year")


class CoffeeTree(db.Model):
    __tablename__ = "coffee_tree"
    __table_args__ = MYSQL_TABLE_OPTIONS

    tree_id = db.Column(db.Integer, primary_key=True)
    farm_id = db.Column(db.Integer, db.ForeignKey("farm.farm_id", ondelete="CASCADE"))
    name = db.Column(db.String(255))
    date_planted = db.Column(db.Date)
    # Thesis section 2.3 treats this as distinct from date_planted: "recorded
    # automatically at the time the tree profile is created," not something
    # the farmer enters. Set once by coffee_tree_service.create_tree() and
    # never touched by an edit.
    date_documented = db.Column(db.Date)
    # When the record was last changed, in UTC. For offline edits it is when the
    # farmer made the change on the phone, so an older edit that arrives late
    # does not overwrite a newer one (see services/coffee_tree_service.py).
    edited_at = db.Column(db.DateTime)
    age = db.Column(db.Integer)
    type = db.Column(db.String(100))  # coffee variety, e.g. "arabica" / "robusta"
    coordinate = db.Column(db.String(255))  # GPS pin, "<lat>,<lng>" e.g. "16.4023,120.5960"
    # A human-readable place name for `coordinate`, reverse-geocoded client-side
    # the same way Farm.address is (services/gis/geocoding.ts). Best-effort: a
    # tree added while offline, or wherever the geocoder has nothing to say
    # about a coordinate, simply has none.
    address = db.Column(db.String(500))
    # Where the photographs live in Dropbox (thesis 2.4.2), e.g.
    # "/farms/3/tree-1758450000.jpg". Only the path is stored; the photo is
    # fetched through GET /api/coffee-trees/<id>/photos/<kind>.
    tree_photo_path = db.Column(db.String(500))
    leaf_photo_path = db.Column(db.String(500))
    # The LEAF_ATTRIBUTES ticked for this tree's leaf, e.g. ["glossy_surface"]
    leaf_attributes = db.Column(db.JSON)
    # This tree's number among the trees of its variety on its farm (1, 2,
    # 3...), never reused. Together with the farm's code and the variety letter
    # it makes the code people read, e.g. "SCP-01-A001" (see `display_id`).
    tree_number = db.Column(db.Integer)
    # Optional measurements for profiling a tree (the adviser's list). All
    # blank until the owner fills in "More tree details".
    height_cm = db.Column(db.Integer)
    canopy_cm = db.Column(db.Integer)
    vigor = db.Column(db.String(10))  # one of VIGOR_LEVELS
    first_flowering_months = db.Column(db.Integer)  # tree age at its first flowers
    first_fruiting_months = db.Column(db.Integer)  # tree age at its first cherries
    yield_per_tree_kg = db.Column(db.Numeric(8, 2))
    notes = db.Column(db.String(1000))
    # Trees to confirm (Figma 667:1751): the leaf classifier's Arabica share
    # (0-100) when the tree was added, and whether the owner has confirmed the
    # variety. A tree saved with "Not sure" keeps the AI's likelier pick as
    # its `type` (so estimates count it as that) and stays unconfirmed. Trees
    # from before this, whose variety the owner picked, count as confirmed.
    ai_arabica_pct = db.Column(db.SmallInteger)
    variety_confirmed = db.Column(db.Boolean, nullable=False, default=True, server_default=db.true())
    variety_confirmed_at = db.Column(db.DateTime)

    @property
    def label(self) -> str:
        """What to call the tree in messages: its name, or its code when the
        owner left the name blank."""
        return self.name or self.display_id or "Tree"

    @property
    def display_id(self) -> str | None:
        """The human-readable code, e.g. "SCP-01-A001" (Arabica) or
        "SCP-01-R001" (Robusta). None until the tree has
        its number (a tree added offline gets it when it uploads). The QR tag
        still carries the internal id (`TREE-<tree_id>`), not this code."""
        if self.tree_number is None or self.farm is None or not self.farm.code:
            return None
        return f"{self.farm.code}-{variety_letter(self.type)}{self.tree_number:03d}"

    def to_dict(self) -> dict:
        # Matches frontend/src/types/GISTypes.ts's CoffeeTreeJSON field-for-
        # field, so the existing toCoffeeTree() fixture converter can be
        # reused unchanged for real API responses.
        lat, lng = (float(v) for v in self.coordinate.split(",")) if self.coordinate else (None, None)
        return {
            "id": self.tree_id,
            "farmId": self.farm_id,
            "farm": self.farm.name if self.farm else "",
            "name": self.name,
            "displayId": self.display_id,
            "treeNumber": self.tree_number,
            "coffeeType": self.type,
            "coordinates": [lng, lat],
            "address": self.address,
            "datePlanted": self.date_planted.isoformat() if self.date_planted else None,
            "dateDocumented": self.date_documented.isoformat() if self.date_documented else None,
            "editedAt": self.edited_at.isoformat() + "Z" if self.edited_at else None,
            "treeAge": _format_age(self.date_planted),
            "qrCode": f"TREE-{self.tree_id}",
            "treePhotoUrl": self._photo_url("tree", self.tree_photo_path),
            "leafPhotoUrl": self._photo_url("leaf", self.leaf_photo_path),
            "leafAttributes": self.leaf_attributes or [],
            "heightCm": self.height_cm,
            "canopyCm": self.canopy_cm,
            "vigor": self.vigor,
            "firstFloweringMonths": self.first_flowering_months,
            "firstFruitingMonths": self.first_fruiting_months,
            "yieldPerTreeKg": float(self.yield_per_tree_kg) if self.yield_per_tree_kg is not None else None,
            "notes": self.notes,
            "aiArabicaPct": self.ai_arabica_pct,
            "varietyConfirmed": bool(self.variety_confirmed) if self.variety_confirmed is not None else True,
            "varietyConfirmedAt": self.variety_confirmed_at.isoformat() + "Z" if self.variety_confirmed_at else None,
        }

    def to_guest_dict(self) -> dict:
        """A tree as someone browsing without an account sees it: the whole
        profile, photos included (thesis Table 8: a roaster views tree
        profiles and photographs without logging in)."""
        return self.to_dict()

    def _photo_url(self, kind: str, path: str | None) -> str | None:
        # A relative API URL rather than a Dropbox link: links expire after a
        # few hours and would be stale in a cached list, and this route also
        # checks the requester may see the tree.
        if not path:
            return None
        # The route is the same for every photo a tree ever has, so a retaken
        # photo would be shown from the phone's image cache under the old one.
        # `v` changes with the stored file (a hash, so the Dropbox path itself
        # still never leaves the server); the route ignores it.
        version = hashlib.sha1(path.encode()).hexdigest()[:10]
        return f"/api/coffee-trees/{self.tree_id}/photos/{kind}?v={version}"
