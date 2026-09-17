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

    owner = db.relationship("User", foreign_keys=[farm_owner_id])
    bounds = db.relationship("Bounds", foreign_keys=[coords_id])
