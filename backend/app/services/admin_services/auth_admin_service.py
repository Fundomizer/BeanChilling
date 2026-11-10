from app.models import User, UserType
from app.extensions import db
from app.exceptions.auth_exceptions import InvalidCredentialsError, AccountSuspendedError
from app.services import activity_log_service


def auth_adm(email: str, password: str) -> User:
    user: User = User.query.filter_by(email=email).first()

    # Check email
    if user is None:
        print("Checking email")
        activity_log_service.record(
            title="Failed Login Attempt",
            description=f"Unknown admin email, {email}",
            category="failed_login",
            user_id=None
        )
        raise InvalidCredentialsError()

    # Check password
    if not user.check_password(password):
        activity_log_service.record(
            user_id=user.user_id if user else None,
            title="Failed Login Attempt",
            description=f"Wrong password for {email}." if user else f"No account for {email}.",
            category="failed_login",
        )
        raise InvalidCredentialsError()

    if user.type != UserType.SYSTEM_ADMINISTRATOR:
        activity_log_service.record(
            user_id=user.user_id,
            title="Wrong user role",
            description="Login refused: the account does not have access to this resource.",
            category="failed_login",
        )
        raise InvalidCredentialsError()

    if not user.is_active:
        activity_log_service.record(
            user_id=user.user_id,
            title="Suspended Account Login Attempt",
            description="Login refused: the account is suspended.",
            category="failed_login",
        )
        raise AccountSuspendedError()

    activity_log_service.record(
        user_id=user.user_id,
        title="User Logged In",
        description="Successful login.",
        category="login",
    )

    return user

