from marshmallow import EXCLUDE, Schema, fields, validate

_EMAIL_RE = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class ProfileUpdateSchema(Schema):
    # The edit screen sends the whole form every time; unknown keys (avatar_url
    # and the like) are ignored rather than rejected.
    class Meta:
        unknown = EXCLUDE

    first_name = fields.Str(validate=validate.Length(min=1, max=255))
    # A single-word full name splits into a blank last name on the frontend
    last_name = fields.Str(validate=validate.Length(max=255))
    email = fields.Str(
        validate=[
            validate.Length(max=255),
            validate.Regexp(_EMAIL_RE, error="Not a valid email address."),
        ]
    )
    phone_number = fields.Str(validate=validate.Length(max=50))
    address = fields.Str(validate=validate.Length(max=500))
    city_province = fields.Str(validate=validate.Length(max=255))


class NotificationSettingsSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    enabled = fields.Bool(required=True)
