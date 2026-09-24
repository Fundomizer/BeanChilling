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
    # Drives the row icon on the Activity Logs screen (frontend/src/assets/
    # activityCategories.ts) -- not in the original ERD dump.
    category = db.Column(db.String(50))

    # Who the entry is about, for the admin's system log. None for system
    # events that belong to no account (e.g. a server error).
    user = db.relationship("User", foreign_keys=[user_id])

    def to_dict(self) -> dict:
        # date/time are recorded in UTC (see activity_log_service.record), which
        # is what the frontend assumes when it stitches them into one instant.
        return {
            "log_id": self.log_id,
            "user_id": self.user_id,
            "farm_id": self.farm_id,
            "category": self.category,
            "title": self.title,
            "description": self.description,
            "date": self.date.isoformat() if self.date else None,
            "time": self.time.strftime("%H:%M:%S") if self.time else "00:00:00",
        }
