"""Runs the BeanChilling backend inside the app, for the phone-only test build.

Started by EmbeddedServerProvider on a background thread. The data lives in
one SQLite file in the app's private storage, copied from the bundled
snapshot on first launch; the server listens on 127.0.0.1 only, so nothing
else on the network can reach it.
"""
import json
import os
import secrets
import time

PORT = 5002


def _secrets(data_dir: str) -> dict:
    """Signing keys generated on first launch and kept, so sign-ins survive restarts."""
    path = os.path.join(data_dir, "server-secrets.json")
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    keys = {name: secrets.token_urlsafe(48) for name in ("SECRET_KEY", "JWT_SECRET_KEY")}
    with open(path, "w") as f:
        json.dump(keys, f)
    return keys


def main(data_dir: str, db_path: str) -> None:
    started = time.monotonic()
    os.environ["DATABASE_URL"] = f"sqlite:///{db_path}"
    os.environ.update(_secrets(data_dir))

    from waitress import serve

    from app import create_app

    server = create_app()
    print(f"Backend ready in {time.monotonic() - started:.1f} s, serving on 127.0.0.1:{PORT}")
    serve(server, host="127.0.0.1", port=PORT, threads=4)
