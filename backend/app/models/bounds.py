from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class Bounds(db.Model):
    """A farm's map bounding box (Figure 6 ERD). Populated once GIS mapping
    (feature/gis) lands; not touched by auth."""

    __tablename__ = "bounds"
    __table_args__ = MYSQL_TABLE_OPTIONS

    coords_id = db.Column(db.Integer, primary_key=True)
    min_lat = db.Column(db.Numeric(10, 8))
    min_long = db.Column(db.Numeric(11, 8))
    max_lat = db.Column(db.Numeric(10, 8))
    max_long = db.Column(db.Numeric(11, 8))
