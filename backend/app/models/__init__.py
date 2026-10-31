"""Import every model so Flask-Migrate's autogenerate can see them all, and
so callers can do `from app.models import User` instead of reaching into
each submodule directly."""
from app.models.activity_log import ActivityLog
from app.models.bounds import Bounds
from app.models.coffee_tree import CoffeeTree
from app.models.farm import Farm
from app.models.farm_inquiry import FarmInquiry
from app.models.farm_user import FarmUser
from app.models.harvest_record import HarvestRecord
from app.models.revoked_token import RevokedToken
from app.models.support_ticket import SupportTicket
from app.models.user import User, UserType

__all__ = [
    "ActivityLog",
    "Bounds",
    "CoffeeTree",
    "Farm",
    "FarmInquiry",
    "FarmUser",
    "HarvestRecord",
    "RevokedToken",
    "SupportTicket",
    "User",
    "UserType",
]
