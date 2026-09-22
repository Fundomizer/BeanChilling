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
    # Added for the Log Harvest / Harvest Records screens (frontend/src/types/
    # HarvestTypes.ts's HarvestRecordDto) -- not in the original ERD dump,
    # which only tracked yields and dates, not the unit/grade/method/notes a
    # farmer actually records per the thesis's harvest-logging use case.
    unit = db.Column(db.String(50))
    quality_grade = db.Column(db.String(100))
    harvest_method = db.Column(db.String(100))
    notes = db.Column(db.String(1000))
    # Thesis Figure 19 ("Harvesting Records"): the Log Harvest form lists this
    # alongside quantity/grade/method -- optional (unlike those), since a
    # farmer often logs a harvest before a sale price is settled.
    selling_price = db.Column(db.Numeric(10, 2))

    def to_dict(self) -> dict:
        # raw_yield backs "quantity" -- it's the same real-world value (how
        # much was harvested); processed_yield/blooming_date/post_harvest_date/
        # roast_type stay unused here, reserved for a future roasting-side
        # feature rather than the farmer's harvest-logging flow this serves.
        return {
            "harvest_id": self.harvest_rec_id,
            "farm_id": self.farm_id,
            "farm_name": self.farm.name if self.farm else None,
            "harvest_date": self.harvest_date.isoformat() if self.harvest_date else None,
            "quantity": float(self.raw_yield) if self.raw_yield is not None else None,
            "unit": self.unit,
            "quality_grade": self.quality_grade,
            "harvest_method": self.harvest_method,
            "selling_price": float(self.selling_price) if self.selling_price is not None else None,
            "notes": self.notes,
        }
