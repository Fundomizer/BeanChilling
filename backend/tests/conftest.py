"""Shared pytest fixtures.

Tests run against an in-memory SQLite database, not the real MySQL instance
-- that keeps the suite fast and independent of whether WAMP happens to be
running on whoever's machine runs `pytest`. Flask-SQLAlchemy already pins
`:memory:` SQLite URLs to a single shared connection (StaticPool) under the
hood, so every query in a test sees the same schema without extra config.

This does mean the suite never exercises anything MySQL-specific (the
InnoDB/utf8mb4 `__table_args__` fix in app/models/_table_options.py, for
instance) -- that was already verified by hand against real MySQL when it
was built; these tests are about the application logic, not the DDL.
"""
import pytest

from app import create_app
from app.config import Config
from app.extensions import db as _db


class TestConfig(Config):
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    TESTING = True
    # Long enough to avoid PyJWT's InsecureKeyLengthWarning cluttering test
    # output; not meant to be a real secret.
    JWT_SECRET_KEY = "test-only-jwt-secret-not-for-real-use-00000000"


@pytest.fixture
def app():
    application = create_app(TestConfig)
    with application.app_context():
        _db.create_all()
        yield application
        _db.session.remove()
        _db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def db(app):
    return _db
