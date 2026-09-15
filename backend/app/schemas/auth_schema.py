from marshmallow import Schema, fields, validate

from app.models import UserType

# Deliberately not marshmallow's fields.Email -- that requires the extra
# `email-validator` dependency. A basic shape check is enough here; real
# deliverability is proven by the user actually logging in.
_EMAIL_RE = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class RegisterSchema(Schema):
    first_name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    last_name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    email = fields.Str(
        required=True,
        validate=[
            validate.Length(max=255),
            validate.Regexp(_EMAIL_RE, error="Not a valid email address."),
        ],
    )
    password = fields.Str(required=True, load_only=True, validate=validate.Length(min=8, max=128))
    # System Administrator is deliberately excluded -- see UserType docstring.
    type = fields.Str(required=True, validate=validate.OneOf(UserType.SELF_REGISTERABLE))


class LoginSchema(Schema):
    email = fields.Str(required=True)
    password = fields.Str(required=True, load_only=True)
