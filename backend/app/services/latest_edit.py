"""Latest edit wins (Robe, Oct 30 2026): no prompt when two edits of the same
record cross. The one made last is kept, judged by when it was made, not by
when it reached the server -- an edit made offline on Monday and synced on
Wednesday loses to one made online on Tuesday."""
from datetime import datetime, timezone


def as_utc_naive(moment: datetime | None) -> datetime:
    """The columns are naive UTC; the app sends ISO times with a zone."""
    if moment is None:
        return datetime.now(timezone.utc).replace(tzinfo=None)
    if moment.tzinfo is not None:
        moment = moment.astimezone(timezone.utc).replace(tzinfo=None)
    return moment


def is_older_than_record(edited_at: datetime | None, record_edited_at: datetime | None) -> bool:
    """True when this edit was made before the record's last one, so it is skipped."""
    if edited_at is None or record_edited_at is None:
        return False
    return as_utc_naive(edited_at) < record_edited_at
