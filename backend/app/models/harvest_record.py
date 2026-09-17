from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class HarvestRecord(db.Model):
    __tablename__ = "harvest_record"
    __table_args__ = MYSQL_TABLE_OPTIONS

    harvest_rec_id = db.Column(db.Integer, primary_key=True)
    farm_id = db.Column(db.Integer, db.ForeignKey("farm.farm_id", ondelete="CASCADE"))
    raw_yield = db.Column(db.Numeric(10, 2))
    processed_yield = db.Column(db.Numeric(10, 2))
    blooming_date = db.Column(db.Date)
    harvest_date = db.Column(db.Date)
    post_harvest_date = db.Column(db.Date)
    roast_type = db.Column(db.String(100))
    date_created = db.Column(db.Date)
