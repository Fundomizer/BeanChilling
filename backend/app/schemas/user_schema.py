from marshmallow import EXCLUDE, Schema, fields, validate
from marshmallow import Schema, fields, validate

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
    show_contact = fields.Bool()


class ChangePasswordSchema(Schema):
    # Figure 25/40 ("Change Password"): current password for verification,
    # then a new one -- the confirm-new-password field is a frontend-only
    # check that the two typed values match, same as SignupScreen never
    # sends a password confirmation to the backend either.
    class Meta:
        unknown = EXCLUDE

    current_password = fields.Str(required=True, load_only=True)
    new_password = fields.Str(
        required=True, load_only=True, validate=validate.Length(min=8, max=128))


class DeleteAccountSchema(Schema):
    """Deleting the account asks for the password again, like changing it does."""

    class Meta:
        unknown = EXCLUDE

    password = fields.Str(required=True, load_only=True)


_NOT_BLANK = validate.Regexp(r"^\s*\S", error="Cannot be blank.")


class UpdateUserSchema(Schema):
    first_name = fields.Str(validate=[validate.Length(max=255), _NOT_BLANK])
    last_name = fields.Str(validate=[validate.Length(max=255), _NOT_BLANK])
    email = fields.Str(
        validate=[
            validate.Length(max=255),
            validate.Regexp(_EMAIL_RE, error="Not a valid email address."),
        ]
    )
