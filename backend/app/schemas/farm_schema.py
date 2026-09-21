from marshmallow import EXCLUDE, Schema, fields, validate


class FarmWriteSchema(Schema):
    # The frontend's FarmWriteDto also sends owner_name (derived from the
    # signed-in user, so never stored) and could send image_url (no photo
    # storage yet) -- ignored rather than rejected.
    class Meta:
        unknown = EXCLUDE

    name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    altitude = fields.Int(required=False, allow_none=True)
    processes = fields.Str(required=False, allow_none=True, validate=validate.Length(max=255))
    size = fields.Decimal(required=False, allow_none=True, places=2)
    address = fields.Str(required=False, allow_none=True, validate=validate.Length(max=500))
    farming_practices = fields.Str(required=False, allow_none=True, validate=validate.Length(max=1000))
    permissions = fields.List(fields.Str(validate=validate.Length(max=255)), required=False, allow_none=True)
    # [longitude, latitude], the order the map uses
    coordinates = fields.List(fields.Float(), required=False, allow_none=True, validate=validate.Length(equal=2))
