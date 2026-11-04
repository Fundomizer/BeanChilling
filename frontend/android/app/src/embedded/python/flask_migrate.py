"""Stand-in for Flask-Migrate on the phone-only build: the bundled SQLite file
already has the current schema and the phone never runs `flask db`, so this
skips loading alembic, which slowed the server's start."""


class Migrate:
    def init_app(self, app, db=None, **kwargs):
        pass
