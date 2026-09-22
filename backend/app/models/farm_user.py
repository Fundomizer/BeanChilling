from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class FarmUser(db.Model):
    """Junction table granting a user access to a farm at a given permission
    level (thesis section 2.4.4) -- separate from `User.type`, which only
    says what *kind* of account a user has, not which farms they can touch.
    """

    __tablename__ = "farm_user"
    __table_args__ = MYSQL_TABLE_OPTIONS

    farm_user_id = db.Column(db.Integer, primary_key=True)
    farm_id = db.Column(db.Integer, db.ForeignKey("farm.farm_id", ondelete="CASCADE"))
    user_id = db.Column(db.Integer, db.ForeignKey("user.user_id", ondelete="CASCADE"))
    # Permission level for the grant. Only "view" exists so far: roasters see a
    # farm's map and tree profiles but change nothing.
    permissions = db.Column(db.String(255))

    user = db.relationship("User", foreign_keys=[user_id])

    VIEW = "view"
