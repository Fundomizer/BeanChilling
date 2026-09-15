"""Unit tests for the User model in isolation (thesis section 2.5.1: "account
type logic ... tree profile field validation" -- the account-type half of
that, on the one model that exists so far)."""
from app.models import User, UserType


def test_set_password_hashes_rather_than_storing_plaintext(app):
    user = User(first_name="Robe", last_name="Abadecio", email="a@b.test", type=UserType.FARM_OWNER)
    user.set_password("correct-password")

    assert user.hashed_password != "correct-password"


def test_check_password_accepts_the_right_password(app):
    user = User(first_name="Robe", last_name="Abadecio", email="a@b.test", type=UserType.FARM_OWNER)
    user.set_password("correct-password")

    assert user.check_password("correct-password") is True


def test_check_password_rejects_the_wrong_password(app):
    user = User(first_name="Robe", last_name="Abadecio", email="a@b.test", type=UserType.FARM_OWNER)
    user.set_password("correct-password")

    assert user.check_password("wrong-password") is False


def test_new_user_defaults_to_active(app, db):
    user = User(first_name="Robe", last_name="Abadecio", email="a@b.test", type=UserType.FARM_OWNER)
    user.set_password("whatever-123")
    db.session.add(user)
    db.session.commit()

    assert user.is_active is True


def test_to_dict_never_includes_the_password_hash(app, db):
    # is_active's column default is applied by SQLAlchemy at flush time, not
    # when the object is constructed -- committed here so to_dict() sees it
    # the same way every real caller does (auth_service always commits
    # before returning a user).
    user = User(first_name="Robe", last_name="Abadecio", email="a@b.test", type=UserType.COFFEE_ROASTER)
    user.set_password("whatever-123")
    db.session.add(user)
    db.session.commit()

    data = user.to_dict()

    assert "hashed_password" not in data
    assert data["type"] == UserType.COFFEE_ROASTER
    assert data["is_active"] is True
