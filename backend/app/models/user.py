from datetime import date

from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db
from app.models._table_options import MYSQL_TABLE_OPTIONS


class UserType:
    """The three account roles from the thesis (sections 2.4.3 / 3.1 / 3.4).

    System Administrator accounts are provisioned via the `create-admin`
    CLI command, not the public /api/auth/register endpoint -- the thesis
    describes admins as managed by "designated administrators", not
    self-registered.
    """

    FARM_OWNER = "farm_owner"
    # Retired: roasters browse every farm without an account (the paper's
    # update). Kept so existing rows still load; nobody can register or sign
    # in as one any more (routes/auth_route.py).
    COFFEE_ROASTER = "coffee_roaster"
    SYSTEM_ADMINISTRATOR = "system_administrator"

    ALL = (FARM_OWNER, COFFEE_ROASTER, SYSTEM_ADMINISTRATOR)
    SELF_REGISTERABLE = (FARM_OWNER,)


class User(db.Model):
    __tablename__ = "user"
    __table_args__ = MYSQL_TABLE_OPTIONS

    user_id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(255), nullable=False)
    last_name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), nullable=False, unique=True)
    hashed_password = db.Column(db.String(255), nullable=False)
    type = db.Column(db.String(50), nullable=False)
    date_created = db.Column(db.Date, nullable=False, default=date.today)
    # Backs the "disable or deactivate accounts" System Administrator user
    # story (thesis section 3.1) and the Suspended Accounts admin screen
    # (Figure 47). server_default is needed alongside default= so existing
    # rows get a value when this migrates in, not just new ones.
    is_active = db.Column(db.Boolean, nullable=False, default=True, server_default=db.text("1"))
    # Profile fields the Edit Information screen collects, and the master
    # notification switch on the Settings screen -- none were in the ERD dump.
    phone_number = db.Column(db.String(50))
    address = db.Column(db.String(500))
    city_province = db.Column(db.String(255))
    notifications_enabled = db.Column(
        db.Boolean, nullable=False, default=True, server_default=db.text("1")
    )
    # Thesis Table 8: the owner chooses whether roasters see their email and
    # phone on the farm pages. On by default, matching what Add Farm's consent
    # text tells them; the owner's name is always shown.
    show_contact = db.Column(db.Boolean, nullable=False, default=True, server_default=db.text("1"))

    def set_password(self, plain_password: str) -> None:
        self.hashed_password = generate_password_hash(plain_password)

    def check_password(self, plain_password: str) -> bool:
        return check_password_hash(self.hashed_password, plain_password)

    def to_dict(self) -> dict:
        return {
            "user_id": self.user_id,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "email": self.email,
            "type": self.type,
            "is_active": self.is_active,
            "date_created": self.date_created.isoformat() if self.date_created else None,
        }

    def to_profile_dict(self) -> dict:
        # Shape of CurrentUserDto (frontend/src/types/DrawerTypes.ts), served
        # by /api/users/me to both the navigation drawer and the edit screen.
        return {
            "first_name": self.first_name,
            "last_name": self.last_name,
            "type": self.type,
            "email": self.email,
            "phone_number": self.phone_number or "",
            "address": self.address or "",
            "city_province": self.city_province or "",
            "show_contact": self.show_contact,
        }
