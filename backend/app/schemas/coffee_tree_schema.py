from marshmallow import EXCLUDE, Schema, fields, validate


class CoffeeTreeWriteSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    type = fields.Str(required=True, validate=validate.OneOf(["arabica", "robusta"]))
    date_planted = fields.Date(required=True)
    lat = fields.Float(required=True)
    lng = fields.Float(required=True)
    # Paths the phone got back from Dropbox after uploading. Optional here; the
    # route checks they sit inside the farm's own Dropbox folder.
    tree_photo_path = fields.Str(required=False, allow_none=True, validate=validate.Length(max=500))
    leaf_photo_path = fields.Str(required=False, allow_none=True, validate=validate.Length(max=500))
