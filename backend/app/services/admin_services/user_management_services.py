from app.models.user import User
from app.extensions import db
from app.exceptions.auth_exceptions import EmailAlreadyRegisteredError
from sqlalchemy.exc import IntegrityError
from app.services import activity_log_service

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

def create_user(first_name: str, last_name: str, email: str, password: str, type: str) -> dict:
    email = email.strip()

    if db.session.execute(db.select(User.user_id).where(User.email == email)).first() is not None:
        raise EmailAlreadyRegisteredError(email)

    user = User(first_name=first_name.strip(),
                last_name=last_name.strip(), email=email, type=type)
    user.set_password(password)
    db.session.add(user)

    try:
        db.session.commit()
    except IntegrityError:
        # Two requests passed the check above at the same moment. The unique
        # constraint on `email` is the real guard, so treat it as a duplicate.
        db.session.rollback()
        raise EmailAlreadyRegisteredError(email)

    # id, names, email, type, is_active, date_created (no password hash)
    result = user.to_dict()

    activity_log_service.record(
        user_id=user.user_id,
        title="Account Created",
        description="An administrator created your account.",
        category="signup",
    )
    return result
