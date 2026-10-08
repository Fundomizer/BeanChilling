"""Runs the Cloudflare quick tunnel for the capture server and publishes its address, so installed copies of
the app find the new address by themselves after the tunnel restarts (a quick tunnel gets a new link on
every start; the app is installed at the old one).

The address goes into the team's existing Gist as its own file, bc-collection-tunnel.json, next to the main
app's beanchilling-tunnel.json (which is left alone). Same token and Gist as the main app's publisher
(backend/scripts/publish_tunnel_url.py): GIST_TOKEN and GIST_ID, read from the environment or from the
backend's .env.local. Also writes PUBLIC_URL.txt one folder up (next to capture_round2, where the home server keeps it). Everything cloudflared prints still
prints here, so the link can still be copied from this window if publishing ever fails.

Run this INSTEAD of `cloudflared tunnel --url http://localhost:8766`:
  python capture/capture_tunnel.py [--port 8766] [--env C:\\BeanChilling\\backend\\.env.local] [--cloudflared cloudflared]
"""
import argparse
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

GIST_FILE = "bc-collection-tunnel.json"
URL = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com")
HERE = Path(__file__).resolve().parent


def read_env(path):
    """KEY=VALUE lines of a .env file (no extra package needed)."""
    out = {}
    if path and Path(path).is_file():
        for line in Path(path).read_text(encoding="utf-8-sig").splitlines():
            k, sep, v = line.strip().partition("=")
            if sep and not k.startswith("#"):
                out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def publish(token, gist_id, url):
    """Adds/updates only our file in the Gist; the main app's file is untouched."""
    body = {"files": {GIST_FILE: {"content": json.dumps({"api_base": url, "app": "bc-collection",
                                                         "updated_at": datetime.now(timezone.utc).isoformat()})}}}
    req = urllib.request.Request(f"https://api.github.com/gists/{gist_id}", data=json.dumps(body).encode(), method="PATCH",
                                 headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json",
                                          "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "bc-collection-tunnel",
                                          "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode())["files"][GIST_FILE]["raw_url"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", default="8766")
    ap.add_argument("--env", default=str(HERE.parent.parent / "backend" / ".env.local"),
                    help="the backend's .env.local with GIST_TOKEN and GIST_ID")
    ap.add_argument("--cloudflared", default="cloudflared")
    a = ap.parse_args()
    env = {**read_env(a.env), **{k: v for k, v in os.environ.items() if k in ("GIST_TOKEN", "GIST_ID")}}
    token, gist_id = env.get("GIST_TOKEN"), env.get("GIST_ID")
    if not (token and gist_id):
        print(f"[gist] GIST_TOKEN / GIST_ID not found (env or {a.env}): running the tunnel WITHOUT publishing; "
              "phones won't find a new link by themselves.", file=sys.stderr)
    proc = subprocess.Popen([a.cloudflared, "tunnel", "--url", f"http://localhost:{a.port}"],
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    done = False
    try:
        for line in proc.stdout:
            print(line, end="", flush=True)
            m = None if done else URL.search(line)
            if not m:
                continue
            done = True
            (HERE.parent / "PUBLIC_URL.txt").write_text(m.group(0) + "\n", encoding="ascii")
            print(f"[tunnel] Link for the phones: {m.group(0)}  (saved to PUBLIC_URL.txt)", flush=True)
            if token and gist_id:
                try:
                    publish(token, gist_id, m.group(0))
                    print(f"[gist] Published to {GIST_FILE}: installed apps will switch to it by themselves.", flush=True)
                except (urllib.error.URLError, urllib.error.HTTPError, KeyError) as err:
                    print(f"[gist] Could not publish ({err}). Phones need the new link by hand.", file=sys.stderr, flush=True)
        return proc.wait()
    except KeyboardInterrupt:
        proc.terminate()
        return proc.wait()


if __name__ == "__main__":
    sys.exit(main())
