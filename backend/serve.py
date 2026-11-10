"""Runs the backend for phones on the same network to reach -- for testing an
APK on a real device over Wi-Fi, with no USB cable and no `adb reverse`.

`python run.py` (Flask's own dev server, `debug=True`) binds to localhost only
and, more importantly, ships an interactive Python debugger that runs
arbitrary code on an unhandled exception. That's fine while only this machine
can reach it; it stops being fine the moment anyone else on the same Wi-Fi
can. This script runs the same app through Waitress (a plain WSGI server, no
debugger, no reloader) bound to every network interface by default, so other
devices on the network can reach it.

Usage:
    python serve.py
    HOST=0.0.0.0 PORT=5000 python serve.py   # the defaults, spelled out

Waitress runs 8 worker threads and accepts up to 500 open connections
(WAITRESS_THREADS / WAITRESS_CONNECTION_LIMIT to change them). Its own
defaults, 4 and 100, capped the server at about 100 people at once in the
load test (loadtest/); with 8 and 500 it held 300 at once without missing the
targets.

Find this machine's LAN address with `ipconfig` (the "Wireless LAN adapter
Wi-Fi" entry's IPv4 Address) and put it in `frontend/.env` as
`API_BASE_URL=http://<that address>:5000` -- see the comment there for the
other ways to point the app at a backend (USB+adb, the emulator).

This is still a plain HTTP server on a dev machine, one step above localhost
-- it's for testing on a shared/trusted network, not for exposing the app to
the internet. The paper's own "dedicated server" (a real host with a real
deployment) is a separate, later step.
"""
import os
import secrets

from waitress import serve

from app import create_app
from app.config import DEV_JWT_SECRET_KEY, DEV_SECRET_KEY, ENV_LOCAL_PATH, Config


def ensure_real_secrets() -> None:
    """Replaces the public development secrets with generated ones, saved to
    .env.local so they survive restarts.

    The defaults are in the repo, so a server signing tokens with them lets
    anyone forge a login for any account -- admins included. Changing the JWT
    secret signs every existing session out once; everyone logs in again.
    """
    missing = [
        name
        for name, dev_value in (("SECRET_KEY", DEV_SECRET_KEY), ("JWT_SECRET_KEY", DEV_JWT_SECRET_KEY))
        if getattr(Config, name) == dev_value
    ]
    if not missing:
        return

    generated = {name: secrets.token_urlsafe(48) for name in missing}
    existing = ENV_LOCAL_PATH.read_text(encoding="utf-8-sig") if ENV_LOCAL_PATH.exists() else ""
    if existing and not existing.endswith("\n"):
        existing += "\n"
    added = "".join(f"{name}={value}\n" for name, value in generated.items())
    # Plain ASCII, no byte-order mark: python-dotenv misreads a BOM-prefixed first line
    ENV_LOCAL_PATH.write_text(existing + added, encoding="ascii")

    # Config read the environment when it was imported, so update it directly too
    for name, value in generated.items():
        setattr(Config, name, value)
    print(f"Generated {', '.join(missing)} and saved them to {ENV_LOCAL_PATH.name}.")


if __name__ == "__main__":
    # Only when the server really starts (not when a test imports this file)
    ensure_real_secrets()
    server = create_app()
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "5000"))
    threads = int(os.environ.get("WAITRESS_THREADS", "8"))
    connection_limit = int(os.environ.get("WAITRESS_CONNECTION_LIMIT", "500"))
    print(f"Serving on http://{host}:{port} (and every address this machine has), {threads} threads, "
          f"up to {connection_limit} connections -- Ctrl+C to stop")
    serve(server, host=host, port=port, threads=threads, connection_limit=connection_limit)
