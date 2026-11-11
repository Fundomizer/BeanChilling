from marshmallow import EXCLUDE, Schema, fields, validate


class HarvestRecordWriteSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    # When the change was made (ISO 8601). Sent by the app for edits made
    # offline; left out for an edit made online, where "now" is right.
    edited_at = fields.DateTime(required=False)

    farm_id = fields.Int(required=True)
    harvest_date = fields.Date(required=True)
    # A harvest of 0 kg is a mistake, not a record: it would skew the estimate.
    # At least 0.01, the smallest amount the 2-decimal column keeps: 0.0001 was
    # stored as 0.00 (QA 2026-11-09, B5).
    quantity = fields.Float(
        required=True,
        validate=validate.Range(min=0.01, max=100000),
    )
    # The Log harvest screen asks only for farm, date and kg, so the rest are
    # optional; a missing unit means kg (create_harvest's default).
    unit = fields.Str(required=False, validate=validate.Length(min=1, max=50))
    quality_grade = fields.Str(required=False, allow_none=True, validate=validate.Length(min=1, max=100))
    harvest_method = fields.Str(required=False, allow_none=True, validate=validate.Length(min=1, max=100))
    notes = fields.Str(load_default="", validate=validate.Length(max=1000))
