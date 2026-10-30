from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class RevokedToken(db.Model):
    """Tokens ended by signing out. JWTs stay valid until they expire, so
    without this a copied token would keep working for up to an hour (access)
    or 30 days (refresh) after the owner signed out."""

    __tablename__ = "revoked_token"
    __table_args__ = MYSQL_TABLE_OPTIONS

    jti = db.Column(db.String(36), primary_key=True)
    # Kept so old rows can be cleared once the token would have expired anyway
    expires_at = db.Column(db.DateTime, nullable=False)
