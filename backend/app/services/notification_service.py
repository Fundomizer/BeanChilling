"""What a user is told: the important alerts and updates behind the bell on
the Home screen (thesis Figures 8 and 28).

There is no separate notifications table. Everything worth telling someone is
already written to `activity_log` by the service that did it, so a
notification is a view of that log for one user:

- security alerts about their own account (a failed login, a password change);
- a farm being shared with them, or no longer shared (the record
  `farm_service` writes for the roaster it concerns);
- changes other people make to the trees and harvests of a farm shared with
  them (a harvest recorded, a tree added or removed) -- what a roaster follows.
  Edits to the farm's own details are left out: sharing a farm is itself
  logged as one, so including them would tell a roaster the farm "was
  modified" every time it was shared.

A user's own everyday actions are not notifications: they made them, and the
Activity Logs screen already lists them. The master switch on the Settings
screen decides whether any of this is shown.
"""
from sqlalchemy import and_, or_, select

from app.models import ActivityLog, FarmUser, User

# Which of the Settings topics an entry belongs to, by its activity category.
# "security" is not a Settings topic: account alerts are always worth showing.
TOPIC_BY_CATEGORY = {
    "record": "harvest",
    "farm": "farm",
    "tree": "farm",
    "access": "farm",
    "failed_login": "security",
    "password": "security",
}

_OWN_ACCOUNT_CATEGORIES = ("failed_login", "password", "access")
_SHARED_FARM_CATEGORIES = ("tree", "record")

DEFAULT_LIMIT = 50


def list_for_user(user: User, limit: int = DEFAULT_LIMIT) -> dict:
    if not user.notifications_enabled:
        return {"enabled": False, "items": []}

    shared_farms = select(FarmUser.farm_id).where(FarmUser.user_id == user.user_id)
    about_me = and_(
        ActivityLog.user_id == user.user_id,
        ActivityLog.category.in_(_OWN_ACCOUNT_CATEGORIES),
    )
    on_shared_farm_by_others = and_(
        ActivityLog.farm_id.in_(shared_farms),
        ActivityLog.user_id != user.user_id,
        ActivityLog.category.in_(_SHARED_FARM_CATEGORIES),
    )

    logs = (
        ActivityLog.query.filter(or_(about_me, on_shared_farm_by_others))
        .order_by(ActivityLog.date.desc(), ActivityLog.time.desc(), ActivityLog.log_id.desc())
        .limit(limit)
        .all()
    )
    return {"enabled": True, "items": [_to_item(log) for log in logs]}


def _to_item(log: ActivityLog) -> dict:
    return {**log.to_dict(), "topic": TOPIC_BY_CATEGORY.get(log.category, "farm")}
