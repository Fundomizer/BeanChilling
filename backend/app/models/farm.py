from sqlalchemy import func, select
from sqlalchemy.orm import column_property

from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS
from app.models.coffee_tree import CoffeeTree


PROCESSING_METHODS = ("washed", "natural", "honey", "other")


class Farm(db.Model):
    __tablename__ = "farm"
    __table_args__ = MYSQL_TABLE_OPTIONS

    farm_id = db.Column(db.Integer, primary_key=True)
    # Reserved for future soil-composition data. No `soil` table exists yet
    # (the thesis's own scope section explicitly excludes soil/NPK tracking),
    # so this is kept unbacked by a foreign key, matching BEANCHILLING.sql.
    soil_id = db.Column(db.Integer)
    farm_owner_id = db.Column(
        db.Integer, db.ForeignKey("user.user_id", ondelete="SET NULL")
    )
    coords_id = db.Column(
        db.Integer, db.ForeignKey("bounds.coords_id", ondelete="SET NULL")
    )
    name = db.Column(db.String(255), nullable=False)
    altitude = db.Column(db.Integer)
    processes = db.Column(db.String(255))
    size = db.Column(db.Numeric(10, 2))
    # Added for the Add/Edit Farm form (FarmDto in frontend/src/types/
    # FarmTypes.ts) -- not in the original ERD dump.
    address = db.Column(db.String(500))
    farming_practices = db.Column(db.String(1000))
    # Superseded by the farm_user grants (Farm.access_grants): the form's
    # "Permissions" field now names coffee roasters who may view the farm, and
    # that lives in farm_user. Nothing reads or writes this column any more;
    # a later migration can drop it.
    permissions = db.Column(db.JSON)
    coordinate = db.Column(db.String(255))  # farm pin, "<lat>,<lng>" like CoffeeTree.coordinate
    # Short human-readable code like "SCP-01", made once when the farm is
    # created (services/tree_code_service.py) and never changed, not even when
    # the farm is renamed, so the tree codes built from it stay valid.
    code = db.Column(db.String(30), unique=True, index=True)
    # The number the next tree on this farm gets. It only ever goes up, so a
    # deleted tree's number is never given to another tree.
    next_tree_number = db.Column(db.Integer, nullable=False, default=1, server_default=db.text("1"))

    # The outline the owner drew by hand: [[lng, lat], ...], closed. None means
    # "automatic" -- worked out from the trees by services/boundary_service.py.
    boundary = db.Column(db.JSON)

    # What a roaster buys on (shown on the farm's public page):
    # the specific varieties grown, e.g. ["Typica", "Catimor"] (free text),
    varieties = db.Column(db.JSON)
    # how the cherries are processed, from PROCESSING_METHODS,
    processing_methods = db.Column(db.JSON)
    # and whether the owner has coffee to sell.
    for_sale = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())

    owner = db.relationship("User", foreign_keys=[farm_owner_id])
    bounds = db.relationship("Bounds", foreign_keys=[coords_id])
    # cascade="all, delete" (no delete-orphan): removing a farm removes its
    # trees and harvests, while children can still be created by farm_id alone.
    trees = db.relationship("CoffeeTree", backref="farm", lazy="select", cascade="all, delete")
    harvests = db.relationship("HarvestRecord", backref="farm", lazy="select", cascade="all, delete")
    # Rows left from when owners could share a farm with roaster accounts.
    # Nothing reads them any more; kept (not dropped) so no data is lost, and
    # so deleting a farm still clears its old rows. The owner was never a row
    # here -- farm_owner_id is the ownership link.
    access_grants = db.relationship("FarmUser", backref="farm", lazy="select", cascade="all, delete")
    inquiries = db.relationship("FarmInquiry", backref="farm", lazy="select", cascade="all, delete")

    @staticmethod
    def encode_coordinates(coordinates: list[float] | None) -> str | None:
        # The API speaks [lng, lat] (what the map uses); the column stores "lat,lng".
        if not coordinates:
            return None
        lng, lat = coordinates
        return f"{lat},{lng}"

    def to_dict(self, viewer_id: int | None = None) -> dict:
        """`viewer_id` is who is asking. `access` tells the client whether it may
        edit ("owner") or only look ("viewer")."""
        is_owner = viewer_id is None or viewer_id == self.farm_owner_id
        # image_url still isn't backed by a column (needs photo storage).
        data = {
            "access": "owner" if is_owner else "viewer",
            "farm_id": self.farm_id,
            "name": self.name,
            "code": self.code,
            "farm_owner_id": self.farm_owner_id,
            "altitude": self.altitude,
            "size": float(self.size) if self.size is not None else None,
            "processes": self.processes,
            "tree_count": self.tree_count,
            "owner_name": (
                f"{self.owner.first_name} {self.owner.last_name}" if self.owner else None
            ),
            "arabica_count": self.arabica_count,
            "robusta_count": self.robusta_count,
            "address": self.address or "",
            "farming_practices": self.farming_practices or "",
            "varieties": self.varieties or [],
            "processing_methods": self.processing_methods or [],
            "for_sale": bool(self.for_sale),
        }
        if self.coordinate:
            lat, lng = (float(v) for v in self.coordinate.split(","))
            data["coordinates"] = [lng, lat]
        return data


    def to_guest_dict(self) -> dict:
        """What someone browsing without an account sees: the farm itself, but
        not who owns it."""
        data = self.to_dict(viewer_id=-1)
        data.update(access="guest", farm_owner_id=None, owner_name=None)
        return data


def _tree_count_subquery(*filters):
    # A correlated subquery, not a Python loop over self.trees: MySQL/SQLite
    # compute the count directly as part of the same query that fetches the
    # farm row(s), so listing N farms costs one query, not N.
    return (
        select(func.count(CoffeeTree.tree_id))
        .where(CoffeeTree.farm_id == Farm.farm_id, *filters)
        .correlate_except(CoffeeTree)
        .scalar_subquery()
    )


Farm.tree_count = column_property(_tree_count_subquery())
Farm.arabica_count = column_property(_tree_count_subquery(CoffeeTree.type == "arabica"))
Farm.robusta_count = column_property(_tree_count_subquery(CoffeeTree.type == "robusta"))
