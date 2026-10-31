from marshmallow import EXCLUDE, Schema, fields, validate

from app.models.farm import PROCESSING_METHODS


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
    # "permissions" (roaster emails to share the farm with) is gone with the
    # roaster accounts; an older app that still sends it is ignored (EXCLUDE).
    # [longitude, latitude], the order the map uses
    coordinates = fields.List(fields.Float(), required=False, allow_none=True, validate=validate.Length(equal=2))
    # What roasters buy on; see Farm.varieties
    varieties = fields.List(
        fields.Str(validate=validate.Length(min=1, max=50)), required=False, allow_none=True,
        validate=validate.Length(max=10),
    )
    processing_methods = fields.List(
        fields.Str(validate=validate.OneOf(PROCESSING_METHODS)), required=False, allow_none=True,
    )
    for_sale = fields.Bool(required=False)


class FarmInquirySchema(Schema):
    """A roaster's message to a farm owner, sent without an account."""

    class Meta:
        unknown = EXCLUDE

    name = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    contact = fields.Str(required=True, validate=validate.Length(min=3, max=255))
    message = fields.Str(required=True, validate=validate.Length(min=1, max=1000))


class BoundarySchema(Schema):
    """An owner-drawn outline: at least 3 corners, each [lng, lat]."""

    class Meta:
        unknown = EXCLUDE

    polygon = fields.List(
        fields.Tuple((fields.Float(validate=validate.Range(-180, 180)), fields.Float(validate=validate.Range(-90, 90)))),
        required=True,
        validate=validate.Length(min=3, max=200),
    )
