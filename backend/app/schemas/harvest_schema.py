from marshmallow import EXCLUDE, Schema, fields, validate


class HarvestRecordWriteSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    farm_id = fields.Int(required=True)
    harvest_date = fields.Date(required=True)
    quantity = fields.Float(required=True, validate=validate.Range(min=0))
    unit = fields.Str(required=True, validate=validate.Length(min=1, max=50))
    quality_grade = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    harvest_method = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    selling_price = fields.Float(required=False, allow_none=True, validate=validate.Range(min=0))
    notes = fields.Str(load_default="", validate=validate.Length(max=1000))
