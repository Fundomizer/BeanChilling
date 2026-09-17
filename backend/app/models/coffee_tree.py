from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class CoffeeTree(db.Model):
    __tablename__ = "coffee_tree"
    __table_args__ = MYSQL_TABLE_OPTIONS

    tree_id = db.Column(db.Integer, primary_key=True)
    farm_id = db.Column(db.Integer, db.ForeignKey("farm.farm_id", ondelete="CASCADE"))
    name = db.Column(db.String(255))
    date_planted = db.Column(db.Date)
    age = db.Column(db.Integer)
    type = db.Column(db.String(100))  # coffee variety, e.g. "Arabica" / "Robusta"
    coordinate = db.Column(db.String(255))  # GPS pin, e.g. "16.4023,120.5960"
