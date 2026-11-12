from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class HarvestRecord(db.Model):
    __tablename__ = "harvest_record"
    __table_args__ = MYSQL_TABLE_OPTIONS

    harvest_rec_id = db.Column(db.Integer, primary_key=True)
    farm_id = db.Column(db.Integer, db.ForeignKey("farm.farm_id", ondelete="CASCADE"))
    raw_yield = db.Column(db.Numeric(10, 2))
    harvest_date = db.Column(db.Date)
    # Time of day it was picked, on the phone's clock. Filled in by Log
    # harvest (editable) so two records on the same day can be told apart and
    # a duplicate spotted. Older records have none.
    harvest_time = db.Column(db.Time)
    # The kg of each variety in this harvest (Figma redesign, Nov 12: Log
    # harvest asks Arabica and Robusta separately). raw_yield stays the total.
    # Older records have neither; the estimate then splits them by the farm's
    # trees (harvest_estimate_service.variety_kg).
    arabica_kg = db.Column(db.Numeric(10, 2))
    robusta_kg = db.Column(db.Numeric(10, 2))
    date_created = db.Column(db.Date)
    # Last change, UTC; see CoffeeTree.edited_at
    edited_at = db.Column(db.DateTime)
    # Added for the Log Harvest / Harvest Records screens (frontend/src/types/
    # HarvestTypes.ts's HarvestRecordDto) -- not in the original ERD dump,
    # which only tracked yields and dates, not the unit/grade/method/notes a
    # farmer actually records per the thesis's harvest-logging use case.
    unit = db.Column(db.String(50))
    quality_grade = db.Column(db.String(100))
    harvest_method = db.Column(db.String(100))
    notes = db.Column(db.String(1000))

    def to_dict(self) -> dict:
        # raw_yield backs "quantity": how much was harvested
        return {
            "harvest_id": self.harvest_rec_id,
            "edited_at": self.edited_at.isoformat() + "Z" if self.edited_at else None,
            "farm_id": self.farm_id,
            "farm_name": self.farm.name if self.farm else None,
            "harvest_date": self.harvest_date.isoformat() if self.harvest_date else None,
            "harvest_time": self.harvest_time.strftime("%H:%M") if self.harvest_time else None,
            "quantity": float(self.raw_yield) if self.raw_yield is not None else None,
            "arabica_kg": float(self.arabica_kg) if self.arabica_kg is not None else None,
            "robusta_kg": float(self.robusta_kg) if self.robusta_kg is not None else None,
            "unit": self.unit,
            "quality_grade": self.quality_grade,
            "harvest_method": self.harvest_method,
            "notes": self.notes,
        }
