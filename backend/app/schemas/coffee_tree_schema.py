from marshmallow import EXCLUDE, Schema, fields, validate

from app.models.coffee_tree import LEAF_ATTRIBUTES


class CoffeeTreeWriteSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    # When the change was made (ISO 8601). Sent by the app for edits made
    # offline; left out for an edit made online, where "now" is right.
    edited_at = fields.DateTime(required=False)

    name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    type = fields.Str(required=True, validate=validate.OneOf(["arabica", "robusta"]))
    date_planted = fields.Date(required=True)
    lat = fields.Float(required=True)
    lng = fields.Float(required=True)
    # Reverse-geocoded client-side (services/gis/geocoding.ts), same as Farm's
    # address -- optional, since the lookup needs network and may find nothing
    # for a remote coordinate.
    address = fields.Str(required=False, allow_none=True, validate=validate.Length(max=500))
    # Paths the phone got back from Dropbox after uploading. Optional here; the
    # route checks they sit inside the farm's own Dropbox folder.
    tree_photo_path = fields.Str(required=False, allow_none=True, validate=validate.Length(max=500))
    leaf_photo_path = fields.Str(required=False, allow_none=True, validate=validate.Length(max=500))
    # Checkboxes ticked about the leaf; optional, and only the known ones
    leaf_attributes = fields.List(
        fields.Str(validate=validate.OneOf(LEAF_ATTRIBUTES)), required=False, allow_none=True
    )
