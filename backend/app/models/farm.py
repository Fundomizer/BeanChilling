from sqlalchemy import func, select
from sqlalchemy.orm import column_property

from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS
from app.models.coffee_tree import CoffeeTree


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

    owner = db.relationship("User", foreign_keys=[farm_owner_id])
    bounds = db.relationship("Bounds", foreign_keys=[coords_id])
    # cascade="all, delete" (no delete-orphan): removing a farm removes its
    # trees and harvests, while children can still be created by farm_id alone.
    trees = db.relationship("CoffeeTree", backref="farm", lazy="select", cascade="all, delete")
    harvests = db.relationship("HarvestRecord", backref="farm", lazy="select", cascade="all, delete")
    # Coffee roasters the owner has let view this farm (thesis 2.4.4). The
    # owner themself is not a row here -- farm_owner_id is the ownership link.
    access_grants = db.relationship("FarmUser", backref="farm", lazy="select", cascade="all, delete")

    @staticmethod
    def encode_coordinates(coordinates: list[float] | None) -> str | None:
        # The API speaks [lng, lat] (what the map uses); the column stores "lat,lng".
        if not coordinates:
            return None
        lng, lat = coordinates
        return f"{lat},{lng}"

    def to_dict(self, viewer_id: int | None = None) -> dict:
        """`viewer_id` is who is asking. `access` tells the client whether it may
        edit ("owner") or only look ("viewer"), and only the owner is shown who
        else has access -- a roaster shouldn't learn other roasters' emails."""
        is_owner = viewer_id is None or viewer_id == self.farm_owner_id
        # image_url still isn't backed by a column (needs photo storage).
        data = {
            "access": "owner" if is_owner else "viewer",
            "farm_id": self.farm_id,
            "name": self.name,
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
            "permissions": sorted(g.user.email for g in self.access_grants) if is_owner else [],
        }
        if self.coordinate:
            lat, lng = (float(v) for v in self.coordinate.split(","))
            data["coordinates"] = [lng, lat]
        return data


    def to_guest_dict(self) -> dict:
        """What someone browsing without an account sees: the farm itself, but
        not who owns it or who it is shared with."""
        data = self.to_dict(viewer_id=-1)
        data.update(access="guest", farm_owner_id=None, owner_name=None, permissions=[])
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
