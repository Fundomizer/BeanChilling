"""Writes to the `activity_log` table.

Backs the Activity Logs screens shown to all three account types (Figures
10, 30, 43) -- this module is just the write side (called from auth_service
and, later, whatever else should leave a trail); nothing reads this back out
over the API yet.
"""
from datetime import datetime
from typing import Optional

from app.extensions import db
from app.models import ActivityLog


def record(user_id: int, title: str, description: str, farm_id: Optional[int] = None) -> ActivityLog:
    now = datetime.now()
    log = ActivityLog(
        user_id=user_id,
        farm_id=farm_id,
        title=title,
        description=description,
        date=now.date(),
        time=now.time(),
    )
    db.session.add(log)
    db.session.commit()
    return log
