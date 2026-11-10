from app.exceptions.user_exceptions import CannotSuspendAdminError, UserNotFoundError
from app.models.user import User
from app.extensions import db
from app.exceptions.auth_exceptions import EmailAlreadyRegisteredError
from sqlalchemy.exc import IntegrityError
from app.services import activity_log_service
from app.models.user import User, UserType

MAX_REASON_LENGTH = 200  # Reason for ban


def get_users() -> list[dict]:
    stmt = db.select(
        User.user_id,
        User.first_name,
        User.last_name,
        User.email,
        User.phone_number,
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


def _get_user_or_raise(user_id: int) -> User:
    """
    Check whether the user exists or not. Will throw UserNotFoundError if it does not
    """
    user = db.session.get(User, user_id)
    if user is None:
        raise UserNotFoundError(user_id)
    return user


def suspend_user(user_id: int, reason: str | None = None) -> dict:
    user = _get_user_or_raise(user_id)

    if user.type == UserType.SYSTEM_ADMINISTRATOR:
        raise CannotSuspendAdminError(user_id)

    if not user.is_active:
        return user.to_dict()  # already suspended: nothing to change, nothing to log

    user.is_active = False
    db.session.commit()

    description = "Account suspended by an administrator."
    if reason:
        description += f" Reason: {reason[:MAX_REASON_LENGTH]}"

    activity_log_service.record(
        user_id=user.user_id,
        title="Account Suspended",
        description=description,
        category="account_status",
    )
    return user.to_dict()


def unsuspend_user(user_id: int) -> dict:
    user = _get_user_or_raise(user_id)

    if user.is_active:
        return user.to_dict()  # already active

    user.is_active = True
    db.session.commit()

    activity_log_service.record(
        user_id=user.user_id,
        title="Account Reactivated",
        description="Account reactivated by an administrator.",
        category="account_status",
    )
    return user.to_dict()

_FIELD_LABELS = {
    "first_name": "first name",
    "last_name": "last name",
    "email": "email address",
}


def update_user(
    user_id: int,
    *,
    first_name: str | None = None,
    last_name: str | None = None,
    email: str | None = None,
) -> dict:
    """Partial update: a field left as None is not touched. Blank values are
    rejected by the route's schema before they get here."""
    user = _get_user_or_raise(user_id)

    submitted = {"first_name": first_name, "last_name": last_name, "email": email}
    changes = {
        field: value.strip()
        for field, value in submitted.items()
        if value is not None and value.strip() != getattr(user, field)
    }

    if "email" in changes:
        taken = db.session.execute(
            db.select(User.user_id).where(User.email == changes["email"], User.user_id != user_id)
        ).first()
        if taken is not None:
            raise EmailAlreadyRegisteredError(changes["email"])

    if not changes:
        return user.to_dict()  # nothing actually changed: no commit, no log entry

    for field, value in changes.items():
        setattr(user, field, value)

    try:
        db.session.commit()
    except IntegrityError:
        # Another request took the address between the check above and the commit.
        db.session.rollback()
        raise EmailAlreadyRegisteredError(changes.get("email", ""))

    changed = ", ".join(_FIELD_LABELS[field] for field in changes)
    activity_log_service.record(
        user_id=user.user_id,
        title="Account Updated",
        description=f"An administrator updated your {changed}.",
        category="profile_update",
    )
    return user.to_dict()