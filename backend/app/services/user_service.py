from app.extensions import db
from app.models import ActivityLog, Farm, User, UserType
from app.services import dropbox_service
from app.services import activity_log_service

class EmailTakenError(Exception):
    pass


class IncorrectPasswordError(Exception):
    pass


def change_password(user: User, current_password: str, new_password: str) -> None:
    if not user.check_password(current_password):
        raise IncorrectPasswordError()

    user.set_password(new_password)
    db.session.commit()

    activity_log_service.record(
        user_id=user.user_id,
        title="Password Changed",
        description="Your account password was updated.",
        # Matches the frontend's ACTIVITY_ICONS, which already reserves a
        # dedicated "password" -> lock icon ahead of this feature existing.
        category="password",
    )


class AdminAccountError(Exception):
    pass


def delete_account(user: User, password: str) -> None:
    """Removes the user and everything that is theirs: their farms with the
    trees and harvest records under them (the cascade on Farm), any old
    activity log, and then, best effort, each farm's photo folder in Dropbox."""
    if user.type == UserType.SYSTEM_ADMINISTRATOR:
        # Admins are provisioned by the create-admin command, not self-service
        raise AdminAccountError()
    if not user.check_password(password):
        raise IncorrectPasswordError()

    farms = Farm.query.filter_by(farm_owner_id=user.user_id).all()
    folders = [dropbox_service.folder_for_farm(farm.farm_id) for farm in farms]
    for farm in farms:
        db.session.delete(farm)
    # Deleted explicitly rather than relying on the database's ON DELETE
    # CASCADE, which SQLite (used by the tests) does not enforce by default.
    ActivityLog.query.filter_by(user_id=user.user_id).delete()
    db.session.delete(user)
    db.session.commit()
    dropbox_service.delete_quietly(folders)


def update_profile(user: User, **fields) -> User:
    new_email = fields.get("email")
    if new_email and new_email != user.email:
        if User.query.filter_by(email=new_email).first() is not None:
            raise EmailTakenError(new_email)

    for key, value in fields.items():
        setattr(user, key, value)
    db.session.commit()

    activity_log_service.record(
        user_id=user.user_id,
        title="Profile Updated",
        description="Personal account information was updated.",
        category="profile",
    )
    return user

