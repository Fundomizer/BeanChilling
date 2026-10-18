from datetime import datetime, timedelta, timezone

from app.extensions import db
from app.models.activity_log import ActivityLog
from app.models.user import User
from app.models.farm import Farm

DEFAULT_LIMIT = 100
MAX_LIMIT = 1000


def get_activity_logs(
    *,
    category: str | None = None,
    role: str | None = None,
    search: str | None = None,
    since_days: int | None = None,
    limit: int = DEFAULT_LIMIT, #TODO Activity logs stack up fast, this will limit the number of logs being returned
    offset: int = 0,
) -> list[dict]:
    full_name = db.func.concat(User.first_name, " ", User.last_name)

    stmt = (
        db.select(
            ActivityLog.log_id,
            ActivityLog.title,
            ActivityLog.description,
            ActivityLog.date,
            ActivityLog.time,
            ActivityLog.category,
            User.user_id,
            full_name.label("user_name"),
            User.type.label("user_type"),
            Farm.farm_id.label("farm_id"),
            Farm.name.label("farm_name")
        )
        .select_from(ActivityLog)
        .outerjoin(User, User.user_id == ActivityLog.user_id)
        .outerjoin(Farm, Farm.farm_id == ActivityLog.farm_id)
        .order_by(ActivityLog.date.desc(), ActivityLog.time.desc(), ActivityLog.log_id.desc())
        .limit(limit)
        .offset(offset)
    )

    if category:
        stmt = stmt.where(ActivityLog.category == category)
    if role:
        stmt = stmt.where(User.type == role)
    if since_days:
        # date/time are stored in UTC (see activity_log_service.record), so cut off in UTC too.
        cutoff = datetime.now(timezone.utc).date() - timedelta(days=since_days)
        stmt = stmt.where(ActivityLog.date >= cutoff)
    if search:
        like = f"%{search}%"
        stmt = stmt.where(
            db.or_(
                ActivityLog.title.ilike(like),
                ActivityLog.description.ilike(like),
                full_name.ilike(like),
                User.email.ilike(like),
            )
        )

    rows = db.session.execute(stmt).mappings().all()

    return [
        {
            "log_id": row["log_id"],
            # None for system events / unknown emails
            "user_id": row["user_id"],
            "user_name": row["user_name"],      # None when there is no user
            "user_type": row["user_type"],
            "category": row["category"],
            "title": row["title"],
            "description": row["description"],
            "date": row["date"].isoformat() if row["date"] else None,
            "time": row["time"].strftime("%H:%M:%S") if row["time"] else "00:00:00",
            "farm_id": row["farm_id"],
            "farm_name": row["farm_name"]
        }
        for row in rows
    ]
