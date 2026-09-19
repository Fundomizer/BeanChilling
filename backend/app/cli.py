"""Custom `flask` CLI commands."""
import click

from app.extensions import db
from app.models import User, UserType


def register_cli(app):
    @app.cli.command("create-admin")
    @click.option("--first-name", prompt=True)
    @click.option("--last-name", prompt=True)
    @click.option("--email", prompt=True)
    @click.option("--password", prompt=True, hide_input=True, confirmation_prompt=True)
    def create_admin(first_name, last_name, email, password):
        """Creates a System Administrator account.

        Not exposed over the API: the thesis (section 2.4.3) describes admin
        accounts as managed by "designated administrators" rather than
        self-registered, so this is a one-off CLI bootstrap instead of a
        public endpoint. Run with `flask --app run:server create-admin`.
        """
        if User.query.filter_by(email=email).first() is not None:
            click.echo(f"A user with email {email} already exists.")
            return

        user = User(
            first_name=first_name,
            last_name=last_name,
            email=email,
            type=UserType.SYSTEM_ADMINISTRATOR,
        )
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        click.echo(f"Created system administrator {email} (user_id={user.user_id}).")
