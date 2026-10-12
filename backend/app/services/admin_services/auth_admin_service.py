from app.models import User, UserType
from app.extensions import db
from backend.app.exceptions.auth_exceptions import InvalidCredentialsError, AccountSuspendedError


def auth_adm(email: str, password: str) -> User:
    user: User = User.query.filter_by(email=email).first()

    # Check email
    if user is None:
        print("No such admin user found")
        # TODO Call acitvity logger
        raise InvalidCredentialsError()

    # Check password
    if not user.check_password(password):
        print("Wrong admin password")
        # TODO Call acitvity logger
        raise InvalidCredentialsError()

    if user.type != UserType.SYSTEM_ADMINISTRATOR:
        print("Account is not an Admin")
        # TODO Call acitvity logger
        raise InvalidCredentialsError()

    if not user.is_active:
        print("Account is not active")
        # TODO Call acitvity logger
        raise AccountSuspendedError()

    return user
