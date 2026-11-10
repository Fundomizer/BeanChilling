"""Reads and writes the `activity_log` table.

Backs the Activity Logs screens shown to all three account types (Figures
10, 30, 43) and the recent-activity preview on the dashboard. Entries are
written from the services that do something worth leaving a trail for
(auth, farms, trees, harvests, profile edits) and read back by
GET /api/activity-logs.
"""
from datetime import datetime, timezone
from typing import Optional

from app.extensions import db
from app.models import ActivityLog


# activity_log.title and .description are VARCHAR(255)
_MAX = 255


def _fit(text: str) -> str:
    """Cuts a log line to the column, with an ellipsis. A farm named with 240+
    characters made "Farm added - <name>" too long, and the whole farm save
    failed with a 500 (QA 2026-11-10, round 2)."""
    text = text or ""
    return text if len(text) <= _MAX else text[: _MAX - 1] + "…"


def record(
    # None for events that belong to no account (a server error, a failed
    # login for an email nobody registered).
    user_id: Optional[int],
    title: str,
    description: str,
    farm_id: Optional[int] = None,
    category: Optional[str] = None,
) -> ActivityLog:
    # UTC, because the frontend stitches date + time into an ISO instant with
    # a "Z" suffix -- local time here would show up hours off on the phone.
    now = datetime.now(timezone.utc)
    log = ActivityLog(
        user_id=user_id,
        farm_id=farm_id,
        title=_fit(title),
        description=_fit(description),
        category=category,
        date=now.date(),
        time=now.time().replace(microsecond=0),
    )
    db.session.add(log)
    db.session.commit()
    return log


def list_for_user(user_id: int, limit: int = 100) -> list[ActivityLog]:
    return (
        ActivityLog.query.filter_by(user_id=user_id)
        .order_by(ActivityLog.date.desc(), ActivityLog.time.desc(), ActivityLog.log_id.desc())
        .limit(limit)
        .all()
    )
