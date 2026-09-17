from datetime import date

from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


def _format_age(planted: date | None) -> str:
    if planted is None:
        return "unknown"
    months = (date.today().year - planted.year) * 12 + (date.today().month - planted.month)
    if months < 12:
        return f"{max(months, 0)} months"
    years, remainder = divmod(months, 12)
    return f"{years} years, {remainder} months" if remainder else f"{years} years"


class CoffeeTree(db.Model):
    __tablename__ = "coffee_tree"
    __table_args__ = MYSQL_TABLE_OPTIONS

    tree_id = db.Column(db.Integer, primary_key=True)
    farm_id = db.Column(db.Integer, db.ForeignKey("farm.farm_id", ondelete="CASCADE"))
    name = db.Column(db.String(255))
    date_planted = db.Column(db.Date)
    age = db.Column(db.Integer)
    type = db.Column(db.String(100))  # coffee variety, e.g. "arabica" / "robusta"
    coordinate = db.Column(db.String(255))  # GPS pin, "<lat>,<lng>" e.g. "16.4023,120.5960"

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
            "coffeeType": self.type,
            "coordinates": [lng, lat],
            "datePlanted": self.date_planted.isoformat() if self.date_planted else None,
            # No separate "documented at" column yet -- date_planted doubles
            # as both until one exists (thesis section 2.3 treats these as
            # distinct data points).
            "dateDocumented": self.date_planted.isoformat() if self.date_planted else None,
            "treeAge": _format_age(self.date_planted),
            "healthStatus": "unknown",  # no disease-detection feature yet
            "qrCode": f"TREE-{self.tree_id}",
        }
