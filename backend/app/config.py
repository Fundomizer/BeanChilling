"""App config, loaded from environment variables.

`backend/.env` is already taken -- it's the Python virtual environment
created via `python -m venv .env` (see backend/README or CLAUDE.md), not a
dotenv secrets file. So local secrets go in `backend/.env.local` instead
(covered by the root .gitignore's `.env.*` rule same as `.env` would be).
Copy `.env.example` to `.env.local` to get started.
"""
import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env.local")


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-change-me")

    # Default matches a stock WAMP MySQL install (root user, no password,
    # default port 3306) against the `beanchilling` database created from
    # BEANCHILLING.sql -- override via DATABASE_URL for anything else.
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL", "mysql+pymysql://root:@localhost:3306/beanchilling"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # PyJWT warns below 32 bytes for HS256; padded so the warning doesn't
    # show up on a fresh clone before anyone's set a real secret.
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "dev-jwt-secret-change-me-please-0123456789")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=30)
    JWT_TOKEN_LOCATION = ["headers"]

    # Dropbox holds the tree/leaf photographs (thesis 2.4.2). Unset in dev is
    # fine: photo upload then answers 503 and everything else works.
    DROPBOX_APP_KEY = os.environ.get("DROPBOX_APP_KEY")
    DROPBOX_APP_SECRET = os.environ.get("DROPBOX_APP_SECRET")
    DROPBOX_REFRESH_TOKEN = os.environ.get("DROPBOX_REFRESH_TOKEN")
