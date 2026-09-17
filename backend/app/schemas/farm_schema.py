from marshmallow import EXCLUDE, Schema, fields, validate


class FarmWriteSchema(Schema):
    # The frontend's FarmWriteDto also sends owner_name/address/permissions/
    # farming_practices -- not backed by columns yet (see Farm.to_dict()).
    # Ignored rather than rejected, so the real Add Farm screen's request
    # doesn't 400 on fields this schema can't persist yet.
    class Meta:
        unknown = EXCLUDE

    name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    # Optional for now -- the frontend's Add Farm form doesn't collect these
    # yet (see FarmWriteDto in frontend/src/types/FarmTypes.ts), but the
    # columns already exist so a future form update needs no backend change.
    altitude = fields.Int(required=False, allow_none=True)
    processes = fields.Str(required=False, allow_none=True, validate=validate.Length(max=255))
    size = fields.Decimal(required=False, allow_none=True, places=2)
