from app.models.user import User
from app.extensions import db


def get_users() -> list[dict]:
    stmt = db.select(
        User.user_id,
        User.first_name,
        User.last_name,
        User.email,
        User.type,
        User.date_created,
        User.is_active,
    ).order_by(User.date_created.desc(), User.user_id.desc())

    rows = db.session.execute(stmt).mappings().all()

    return [
        {
            **row,
            # Flask's JSON encoder turns dates into HTTP-style strings, so send ISO instead.
            "date_created": row["date_created"].isoformat() if row["date_created"] else None,
        }
        for row in rows
    ]
