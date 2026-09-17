from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class ActivityLog(db.Model):
    __tablename__ = "activity_log"
    __table_args__ = MYSQL_TABLE_OPTIONS

    log_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.user_id", ondelete="CASCADE"))
    farm_id = db.Column(db.Integer, db.ForeignKey("farm.farm_id", ondelete="CASCADE"))
    title = db.Column(db.String(255))
    description = db.Column(db.String(255))
    date = db.Column(db.Date)
    time = db.Column(db.Time)
