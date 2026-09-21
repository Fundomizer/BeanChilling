from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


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
    # FarmTypes.ts) -- not in the original ERD dump. `permissions` is a plain
    # list of names for now: no farm-permissions join table exists yet.
    address = db.Column(db.String(500))
    farming_practices = db.Column(db.String(1000))
    permissions = db.Column(db.JSON)
    coordinate = db.Column(db.String(255))  # farm pin, "<lat>,<lng>" like CoffeeTree.coordinate

    owner = db.relationship("User", foreign_keys=[farm_owner_id])
    bounds = db.relationship("Bounds", foreign_keys=[coords_id])
    # cascade="all, delete" (no delete-orphan): removing a farm removes its
    # trees and harvests, while children can still be created by farm_id alone.
    trees = db.relationship("CoffeeTree", backref="farm", lazy="select", cascade="all, delete")
    harvests = db.relationship("HarvestRecord", backref="farm", lazy="select", cascade="all, delete")

    @staticmethod
    def encode_coordinates(coordinates: list[float] | None) -> str | None:
        # The API speaks [lng, lat] (what the map uses); the column stores "lat,lng".
        if not coordinates:
            return None
        lng, lat = coordinates
        return f"{lat},{lng}"

    def to_dict(self) -> dict:
        # image_url still isn't backed by a column (needs photo storage).
        data = {
            "farm_id": self.farm_id,
            "name": self.name,
            "farm_owner_id": self.farm_owner_id,
            "altitude": self.altitude,
            "size": float(self.size) if self.size is not None else None,
            "processes": self.processes,
            "tree_count": len(self.trees),
            "owner_name": (
                f"{self.owner.first_name} {self.owner.last_name}" if self.owner else None
            ),
            "arabica_count": sum(1 for t in self.trees if t.type == "arabica"),
            "robusta_count": sum(1 for t in self.trees if t.type == "robusta"),
            "address": self.address or "",
            "farming_practices": self.farming_practices or "",
            "permissions": self.permissions or [],
        }
        if self.coordinate:
            lat, lng = (float(v) for v in self.coordinate.split(","))
            data["coordinates"] = [lng, lat]
        return data
