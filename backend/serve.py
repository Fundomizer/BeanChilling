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

from waitress import serve

from app import create_app

server = create_app()

if __name__ == "__main__":
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "5000"))
    print(f"Serving on http://{host}:{port} (and every address this machine has) -- Ctrl+C to stop")
    serve(server, host=host, port=port)
