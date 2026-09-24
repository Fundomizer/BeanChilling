"""Business logic for registration/login. Kept separate from
app/routes/auth_route.py so the HTTP layer stays thin (parse request ->
call service -> serialize response), per the backend's module layout."""
from flask_jwt_extended import create_access_token, create_refresh_token

from app.extensions import db
from app.models import User
from app.services import activity_log_service

# Display labels for the "{role} Signup Successful" log entries shown in
# Figures 10 and 30 -- SYSTEM_ADMINISTRATOR isn't here since that role never
# goes through register_user() (see UserType's docstring).
_ROLE_LABELS = {"farm_owner": "Farmer", "coffee_roaster": "Roaster"}


class EmailAlreadyRegisteredError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


class AccountSuspendedError(Exception):
    pass


def register_user(first_name: str, last_name: str, email: str, password: str, type: str) -> User:
    if User.query.filter_by(email=email).first() is not None:
        raise EmailAlreadyRegisteredError(email)

    user = User(first_name=first_name, last_name=last_name, email=email, type=type)
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    role_label = _ROLE_LABELS.get(type, type)
    activity_log_service.record(
        user_id=user.user_id,
        title=f"{role_label} Signup Successful",
        description="Your account was created successfully.",
        category="signup",
    )
    return user


def authenticate(email: str, password: str) -> User:
    user = User.query.filter_by(email=email).first()
    if user is None or not user.check_password(password):
        # An event for the admin's system log (Objective 6). Tied to the account
        # when the email is a real one, so repeated guesses at one account show.
        activity_log_service.record(
            user_id=user.user_id if user else None,
            title="Failed Login Attempt",
            description=f"Wrong password for {email}." if user else f"No account for {email}.",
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


def issue_tokens(user: User) -> dict:
    """Bundles the claims every protected route needs (role for
    roles_required(), email for convenience) directly into the JWT, so
    routes don't have to hit the DB just to check a user's role.

    The custom claim is named "role", not "type" -- flask-jwt-extended
    already reserves a "type" claim internally to mark a token as "access"
    vs "refresh"; reusing that name here silently overwrites it and breaks
    the access/refresh distinction.
    """
    identity = str(user.user_id)
    claims = {"role": user.type, "email": user.email}
    return {
        "access_token": create_access_token(identity=identity, additional_claims=claims),
        "refresh_token": create_refresh_token(identity=identity, additional_claims=claims),
    }
