"""Publishes the current Cloudflare quick-tunnel URL to a GitHub Gist on
every server start, so the phone app and the admin console can discover it
automatically instead of someone copying it out of this window by hand.

Wraps cloudflared rather than replacing it: run this INSTEAD of
`cloudflared tunnel --url http://localhost:5000` in start_home_server.bat.
Everything cloudflared normally prints still prints here (stdout+stderr
passed through line by line), so the old "copy the URL from this window"
fallback still works if the Gist push ever fails for any reason.

Setup, once:
1. Create a GitHub personal access token (classic) with only the "gist"
   scope: https://github.com/settings/tokens -- never paste it into a chat
   tool; add it straight to the file below.
2. Add it to backend/.env.local: GIST_TOKEN=<the token>
3. Run this script once (it launches cloudflared itself, same as before).
   With no GIST_ID yet, it creates a private Gist and prints
     GIST_ID=<the new id>
   Add that line to .env.local too, so later runs update the same Gist
   instead of creating a new one each time -- the client apps
   (frontend/src/services/discovery.ts, admin/src/services/discovery.ts)
   have this Gist's raw URL baked into their build, so a new Gist id means
   updating and redeploying both.
"""
import json
import os
import re
import ssl
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_LOCAL_PATH = BACKEND_DIR / ".env.local"
load_dotenv(ENV_LOCAL_PATH)

GIST_FILENAME = "beanchilling-tunnel.json"
TUNNEL_URL_PATTERN = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com")
GITHUB_API = "https://api.github.com"

# Waits between publish attempts, in seconds (about a minute in total).
RETRY_WAITS = (2, 5, 10, 20, 30)


def _ssl_context() -> ssl.SSLContext:
    """Checks GitHub's certificate against certifi's up-to-date CA list.
    Python's own list on Windows can fall behind when GitHub changes its
    certificate chain (2026-11-04: the push failed the certificate check
    while curl still worked). Falls back to Python's list without certifi."""
    try:
        import certifi
    except ImportError:
        return ssl.create_default_context()
    return ssl.create_default_context(cafile=certifi.where())


def _is_worth_retrying(err: Exception) -> bool:
    """Network and certificate errors and GitHub 5xx answers can pass on
    their own. A 4xx (bad token, unknown Gist) won't, so it isn't retried."""
    if isinstance(err, urllib.error.HTTPError):
        return err.code >= 500
    return True


def _github_request(method: str, path: str, token: str, body: dict | None = None) -> dict:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    request = urllib.request.Request(
        f"{GITHUB_API}{path}",
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "BeanChilling-tunnel-publisher",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(request, timeout=15, context=_ssl_context()) as response:
        return json.loads(response.read().decode("utf-8"))


def _gist_content(api_base: str) -> str:
    return json.dumps({"api_base": api_base, "updated_at": datetime.now(timezone.utc).isoformat()})


def create_gist(token: str, api_base: str) -> dict:
    """The Gist the client apps read from. Secret (not public/searchable),
    but the raw content URL still needs no auth to read once you have it --
    exactly the "obscure, not secret" character the tunnel URL itself
    already has, so this isn't a new category of exposure."""
    return _github_request(
        "POST",
        "/gists",
        token,
        {
            "description": "BeanChilling: current tunnel URL, auto-updated on each server start",
            "public": False,
            "files": {GIST_FILENAME: {"content": _gist_content(api_base)}},
        },
    )


def update_gist(token: str, gist_id: str, api_base: str) -> dict:
    return _github_request(
        "PATCH",
        f"/gists/{gist_id}",
        token,
        {"files": {GIST_FILENAME: {"content": _gist_content(api_base)}}},
    )


def _stable_raw_url(raw_url: str) -> str:
    """GitHub's API returns a raw_url pinned to this exact commit
    (.../raw/<commit-hash>/<filename>), which never updates again. Stripping
    the hash gives the "latest revision" form the client apps actually need
    -- confirmed serving the newest content directly (not even a redirect)."""
    before, _, filename = raw_url.rpartition("/")
    owner_and_id, _, _commit_hash = before.rpartition("/")
    return f"{owner_and_id}/{filename}"


def publish(token: str, gist_id: str | None, api_base: str) -> tuple[str, str]:
    """Creates the Gist on first run, else updates it. Returns (gist_id,
    stable_raw_url) -- the id is unchanged from the argument unless one
    didn't exist yet."""
    if gist_id:
        result = update_gist(token, gist_id, api_base)
        return gist_id, _stable_raw_url(result["files"][GIST_FILENAME]["raw_url"])

    result = create_gist(token, api_base)
    return result["id"], _stable_raw_url(result["files"][GIST_FILENAME]["raw_url"])


def find_tunnel_url(line: str) -> str | None:
    match = TUNNEL_URL_PATTERN.search(line)
    return match.group(0) if match else None


def save_gist_id(gist_id: str) -> None:
    """Appends GIST_ID to .env.local so the next run reuses this Gist. Plain
    ASCII, no BOM -- matches serve.py's ensure_real_secrets(), which python-
    dotenv would otherwise misread on the first line."""
    existing = ENV_LOCAL_PATH.read_text(encoding="utf-8-sig") if ENV_LOCAL_PATH.exists() else ""
    if existing and not existing.endswith("\n"):
        existing += "\n"
    ENV_LOCAL_PATH.write_text(existing + f"GIST_ID={gist_id}\n", encoding="ascii")


def publish_with_retry(token: str, gist_id: str | None, url: str, sleep=time.sleep) -> bool:
    """Publishes the URL, trying again after each wait in RETRY_WAITS when
    the failure can pass on its own. Returns whether it got published."""
    for attempt in range(len(RETRY_WAITS) + 1):
        try:
            new_gist_id, raw_url = publish(token, gist_id, url)
        except OSError as err:  # URLError, HTTPError and certificate errors are all OSErrors
            if attempt == len(RETRY_WAITS) or not _is_worth_retrying(err):
                print(f"[gist] Could not publish the tunnel URL: {err}. Paste {url} into the Gist by hand.",
                      file=sys.stderr, flush=True)
                return False
            wait = RETRY_WAITS[attempt]
            print(f"[gist] Publishing failed ({err}), trying again in {wait} s.", file=sys.stderr, flush=True)
            sleep(wait)
            continue
        if new_gist_id != gist_id:
            save_gist_id(new_gist_id)
            print(f"[gist] Created a new Gist and saved GIST_ID={new_gist_id} to .env.local.")
            print(f"[gist] Client apps' discovery URL: {raw_url}")
        print(f"[gist] Published {url}.", flush=True)
        return True
    return False


def run_and_publish(token: str | None, gist_id: str | None, port: str) -> int:
    process = subprocess.Popen(
        ["cloudflared", "tunnel", "--url", f"http://localhost:{port}"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )

    # Publishing (with its retry waits) runs beside the output loop, so
    # cloudflared's output keeps printing and its pipe never fills up.
    publisher: threading.Thread | None = None
    assert process.stdout is not None
    try:
        for line in process.stdout:
            print(line, end="", flush=True)
            if publisher or not token:
                continue
            url = find_tunnel_url(line)
            if not url:
                continue
            publisher = threading.Thread(target=publish_with_retry, args=(token, gist_id, url), daemon=True)
            publisher.start()
        exit_code = process.wait()
        if publisher:
            publisher.join()
        return exit_code
    except KeyboardInterrupt:
        process.terminate()
        return process.wait()


def main() -> int:
    token = os.environ.get("GIST_TOKEN")
    if not token:
        print("[gist] GIST_TOKEN is not set in .env.local -- running cloudflared without publishing "
              "(the URL still prints below; paste it into Server Connection by hand as before).",
              file=sys.stderr)
    return run_and_publish(token, os.environ.get("GIST_ID"), os.environ.get("PORT", "5000"))


if __name__ == "__main__":
    sys.exit(main())
