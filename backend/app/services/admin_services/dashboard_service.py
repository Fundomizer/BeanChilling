from app.extensions import db
from app.models.farm import Farm
from app.models.user import User, UserType
from app.services.admin_services.logs_services import get_activity_logs

RECENT_ACTIVITY_COUNT = 3


def _count_users_where(condition):
    return db.func.coalesce(db.func.sum(db.case((condition, 1), else_=0)), 0)


def get_dashboard_stats() -> dict:
    # Excludes the system admin
    user_stmt = db.select(
        _count_users_where(User.type == UserType.FARM_OWNER).label("farmers"),
        _count_users_where(
            User.type == UserType.COFFEE_ROASTER).label("roasters"),
        _count_users_where(User.is_active.is_(False)).label("suspended_users"),
        db.func.count(User.user_id).label("total_users"),
    ).where(User.type != UserType.SYSTEM_ADMINISTRATOR)

    users = db.session.execute(user_stmt).mappings().one()
    total_farms = db.session.scalar(db.select(db.func.count(Farm.farm_id)))

    return {
        "total_farms": int(total_farms or 0),
        "total_users": int(users["total_users"]),
        "farmers": int(users["farmers"]),
        "roasters": int(users["roasters"]),
        "suspended_users": int(users["suspended_users"]),
    }


def get_dashboard() -> dict:
    return {
        "stats": get_dashboard_stats(),
        "recent_activity": get_activity_logs(limit=RECENT_ACTIVITY_COUNT),
    }
