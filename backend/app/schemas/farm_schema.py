from marshmallow import Schema, fields, validate


class FarmWriteSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    # Optional for now -- the frontend's Add Farm form doesn't collect these
    # yet (see FarmWriteDto in frontend/src/types/FarmTypes.ts), but the
    # columns already exist so a future form update needs no backend change.
    altitude = fields.Int(required=False, allow_none=True)
    processes = fields.Str(required=False, allow_none=True, validate=validate.Length(max=255))
    size = fields.Decimal(required=False, allow_none=True, places=2)
