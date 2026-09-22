from marshmallow import EXCLUDE, Schema, fields, validate


class SupportTicketWriteSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    title = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    description = fields.Str(required=True, validate=validate.Length(min=1, max=2000))
