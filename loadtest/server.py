"""Starts the backend the way serve.py does (create_app + waitress), against the
load-test database, without touching .env.local.

Run with the backend's Python; run_loadtest.py starts and stops it for you.
"""
import argparse
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from waitress import serve  # noqa: E402

from app import create_app  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=5099)
    # waitress's default, which is what serve.py (the home server) uses
    parser.add_argument("--threads", type=int, default=4)
    # waitress's default again: at most this many open connections at once
    parser.add_argument("--connection-limit", type=int, default=100)
    args = parser.parse_args()

    name = os.environ.get("DATABASE_URL", "").rsplit("/", 1)[-1].split("?", 1)[0]
    if not name.endswith("_loadtest"):
        sys.exit(f"Refusing to serve '{name}': the load-test server only runs on a *_loadtest database.")

    app = create_app()
    print(f"Load-test backend on http://127.0.0.1:{args.port} ({args.threads} threads, "
          f"{args.connection_limit} connections, database {name})", flush=True)
    serve(app, host="127.0.0.1", port=args.port, threads=args.threads,
          connection_limit=args.connection_limit, _quiet=True)


if __name__ == "__main__":
    main()
