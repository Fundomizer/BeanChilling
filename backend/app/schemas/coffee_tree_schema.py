from datetime import date, timedelta

from marshmallow import EXCLUDE, Schema, ValidationError, fields, validate, validates

from app.models.coffee_tree import LEAF_ATTRIBUTES, VIGOR_LEVELS


class CoffeeTreeWriteSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    # When the change was made (ISO 8601). Sent by the app for edits made
    # offline; left out for an edit made online, where "now" is right.
    edited_at = fields.DateTime(required=False)

    # Optional: a tree with no name is called by its code (SCP-01-A001)
    name = fields.Str(required=False, allow_none=True, validate=validate.Length(max=255))
    type = fields.Str(required=True, validate=validate.OneOf(["arabica", "robusta"]))
    # Optional (Figma redesign, Nov 11): "we never guess a planting date", so
    # a tree whose planting date nobody knows is saved without one
    date_planted = fields.Date(required=False, allow_none=True, load_default=None)
    # Paper 2.3: the documentation date is set automatically when the tree is
    # documented and "can be corrected manually if wrong". The app sends the
    # phone's date when the tree is recorded (so a tree saved offline keeps the
    # day it was documented, not the day it uploads) and the owner can change it
    # on Edit tree. Left out, the server uses today.
    date_documented = fields.Date(required=False)
    # A tree at latitude 999 was accepted (QA Nov 12)
    lat = fields.Float(required=True, validate=validate.Range(min=-90, max=90))
    lng = fields.Float(required=True, validate=validate.Range(min=-180, max=180))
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

    # "More tree details": all optional, blank (None) clears a value
    height_cm = fields.Int(required=False, allow_none=True, validate=validate.Range(min=0, max=2000))
    canopy_cm = fields.Int(required=False, allow_none=True, validate=validate.Range(min=0, max=2000))
    vigor = fields.Str(required=False, allow_none=True, validate=validate.OneOf(VIGOR_LEVELS))
    first_flowering_months = fields.Int(required=False, allow_none=True, validate=validate.Range(min=0, max=600))
    first_fruiting_months = fields.Int(required=False, allow_none=True, validate=validate.Range(min=0, max=600))
    yield_per_tree_kg = fields.Float(required=False, allow_none=True, validate=validate.Range(min=0, max=1000))
    notes = fields.Str(required=False, allow_none=True, validate=validate.Length(max=1000))

    # Trees to confirm: the leaf classifier's Arabica share when the tree was
    # added, and whether the owner has confirmed the variety ("Not sure" on
    # Add tree saves False). Left out on create, a tree counts as confirmed.
    ai_arabica_pct = fields.Int(required=False, allow_none=True, validate=validate.Range(min=0, max=100))
    variety_confirmed = fields.Bool(required=False)
    # Only for Undo after confirming the other variety: the number the tree
    # had before, taken back if no other tree holds it (see update_tree)
    tree_number = fields.Int(required=False, validate=validate.Range(min=1))

    @validates("date_planted")
    def _planted_not_in_future(self, value, **_):
        if value is not None and value > date.today() + timedelta(days=1):
            raise ValidationError("Can't be in the future.")

    @validates("date_documented")
    def _not_in_future(self, value, **_):
        # One day of slack for a phone a time zone ahead of the server
        if value > date.today() + timedelta(days=1):
            raise ValidationError("Can't be in the future.")
