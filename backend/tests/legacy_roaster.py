"""Roaster accounts are retired: roasters browse every farm without one, and
nobody can register or sign in as one (routes/auth_route.py). Accounts made
before that still exist in the database, and a phone may still hold a token
issued to one. Tests that check what such an account can (not) do get it here,
straight from the database rather than through /register."""
from app.extensions import db
from app.models import User, UserType
from app.services.auth_service import issue_tokens


def legacy_roaster(user: dict) -> User:
    existing = User.query.filter_by(email=user["email"]).first()
    if existing is not None:
        return existing
    roaster = User(
        first_name=user["first_name"],
        last_name=user["last_name"],
        email=user["email"],
        type=UserType.COFFEE_ROASTER,
    )
    roaster.set_password(user["password"])
    db.session.add(roaster)
    db.session.commit()
    return roaster


def legacy_roaster_token(user: dict) -> str:
    """An access token issued to an existing roaster account, as if from before the change."""
    return issue_tokens(legacy_roaster(user))["access_token"]
