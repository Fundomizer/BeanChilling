from marshmallow import EXCLUDE, Schema, ValidationError, fields, pre_load, validate, validates

from app.models.farm import PROCESSING_METHODS


class FarmWriteSchema(Schema):
    # The frontend's FarmWriteDto also sends owner_name (derived from the
    # signed-in user, so never stored) and could send image_url (no photo
    # storage yet) -- ignored rather than rejected.
    class Meta:
        unknown = EXCLUDE

    name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    processes = fields.Str(required=False, allow_none=True, validate=validate.Length(max=255))
    size = fields.Decimal(required=False, allow_none=True, places=2)
    address = fields.Str(required=False, allow_none=True, validate=validate.Length(max=500))
    farming_practices = fields.Str(required=False, allow_none=True, validate=validate.Length(max=1000))
    # [longitude, latitude], the order the map uses
    coordinates = fields.List(fields.Float(), required=False, allow_none=True, validate=validate.Length(equal=2))
    # The farm's profile; see Farm.varieties
    varieties = fields.List(
        fields.Str(validate=validate.Length(min=1, max=50)), required=False, allow_none=True,
        validate=validate.Length(max=10),
    )
    processing_methods = fields.List(
        fields.Str(validate=validate.OneOf(PROCESSING_METHODS)), required=False, allow_none=True,
    )

    @pre_load
    def _trim_name(self, data, **_):
        # "   " was saved as a farm name (QA Nov 12): spaces alone are no name
        if isinstance(data, dict) and isinstance(data.get("name"), str):
            data = {**data, "name": data["name"].strip()}
        return data

    @validates("coordinates")
    def _on_earth(self, value, **_):
        if value and not (-180 <= value[0] <= 180 and -90 <= value[1] <= 90):
            raise ValidationError("Not a place on the map.")


class BoundarySchema(Schema):
    """An owner-drawn outline: at least 3 corners, each [lng, lat]."""

    class Meta:
        unknown = EXCLUDE

    polygon = fields.List(
        fields.Tuple((fields.Float(validate=validate.Range(-180, 180)), fields.Float(validate=validate.Range(-90, 90)))),
        required=True,
        validate=validate.Length(min=3, max=200),
    )
