from datetime import date

from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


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
