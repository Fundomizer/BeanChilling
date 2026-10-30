"""Talks to Dropbox, where tree and leaf photographs live (thesis 2.4.2: photo
uploads go from the client straight to Dropbox; MySQL only keeps the path).

The Flask server never handles photo bytes. It holds the Dropbox app's
credentials and does two small things:

* hands a signed-in farm owner a short-lived access token to upload with,
* turns a stored path into a temporary download link when someone with access
  to the tree asks to see it, and
* removes a deleted tree's photos, or a deleted farm's whole folder.

Dropbox access tokens last a few hours, so what we keep in config is a
long-lived *refresh token* (plus the app key and secret) and mint access tokens
from it on demand. Nothing long-lived ever reaches the phone. Create the
Dropbox app with the "App folder" access type and only the `files.content.write`
and `files.content.read` scopes -- then even a leaked short-lived token can only
touch this app's own folder.
"""
import json
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

from flask import current_app

TOKEN_URL = "https://api.dropboxapi.com/oauth2/token"
TEMPORARY_LINK_URL = "https://api.dropboxapi.com/2/files/get_temporary_link"
DELETE_URL = "https://api.dropboxapi.com/2/files/delete_v2"
# Where the phone sends the photo bytes (it is not called from here).
UPLOAD_URL = "https://content.dropboxapi.com/2/files/upload"

REQUEST_TIMEOUT_SECONDS = 15
# Refresh a little early so a token is never handed out with seconds left on it.
EXPIRY_MARGIN_SECONDS = 300


class DropboxNotConfiguredError(Exception):
    """The Dropbox app key, secret or refresh token isn't set."""


class DropboxError(Exception):
    """Dropbox could not be reached, or refused the request."""


_lock = threading.Lock()
_cached_token: str | None = None
_cached_expiry = 0.0  # time.monotonic() value


def is_configured() -> bool:
    cfg = current_app.config
    return bool(cfg.get("DROPBOX_APP_KEY") and cfg.get("DROPBOX_APP_SECRET") and cfg.get("DROPBOX_REFRESH_TOKEN"))


def folder_for_farm(farm_id: int) -> str:
    """The Dropbox folder a farm's photos go in (relative to the app folder)."""
    return f"/farms/{farm_id}"


def is_photo_path_for_farm(path: str, farm_id: int) -> bool:
    """Whether `path` is somewhere inside this farm's folder.

    The phone chooses its own file names, so the server checks what it is told
    to store: a tree may only point at a file in its own farm's folder, never
    at another farm's photo or any other path in the Dropbox app folder.
    """
    if not path or len(path) > 500 or ".." in path.split("/"):
        return False
    return path.startswith(folder_for_farm(farm_id) + "/") and not path.endswith("/")


def _request(url: str, *, form: dict | None = None, body: dict | None = None, headers: dict | None = None) -> dict:
    if form is not None:
        data = urllib.parse.urlencode(form).encode()
        content_type = "application/x-www-form-urlencoded"
    else:
        data = json.dumps(body).encode()
        content_type = "application/json"

    request = urllib.request.Request(url, data=data, method="POST", headers={"Content-Type": content_type, **(headers or {})})
    try:
        with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
            return json.loads(response.read().decode())
    except urllib.error.HTTPError as err:
        raise DropboxError(f"Dropbox returned {err.code}") from err
    except (urllib.error.URLError, TimeoutError, ValueError) as err:
        raise DropboxError("Could not reach Dropbox") from err


def get_access_token() -> tuple[str, int]:
    """A valid short-lived access token and how many seconds it has left."""
    global _cached_token, _cached_expiry

    if not is_configured():
        raise DropboxNotConfiguredError()

    with _lock:
        now = time.monotonic()
        if _cached_token is None or now >= _cached_expiry:
            cfg = current_app.config
            reply = _request(
                TOKEN_URL,
                form={
                    "grant_type": "refresh_token",
                    "refresh_token": cfg["DROPBOX_REFRESH_TOKEN"],
                    "client_id": cfg["DROPBOX_APP_KEY"],
                    "client_secret": cfg["DROPBOX_APP_SECRET"],
                },
            )
            token, lifetime = reply.get("access_token"), int(reply.get("expires_in", 0))
            if not token:
                raise DropboxError("Dropbox did not return an access token")
            _cached_token = token
            _cached_expiry = now + max(lifetime - EXPIRY_MARGIN_SECONDS, 0)

        return _cached_token, max(int(_cached_expiry - now), 0)


def temporary_link(path: str) -> str:
    """A link (valid about four hours) to download the file at `path`."""
    token, _ = get_access_token()
    reply = _request(TEMPORARY_LINK_URL, body={"path": path}, headers={"Authorization": f"Bearer {token}"})
    link = reply.get("link")
    if not link:
        raise DropboxError("Dropbox did not return a link")
    return link


def delete(path: str) -> None:
    """Removes the file, or the folder and everything in it, at `path`."""
    token, _ = get_access_token()
    _request(DELETE_URL, body={"path": path}, headers={"Authorization": f"Bearer {token}"})


def delete_quietly(paths) -> None:
    """Best-effort clean-up after a tree, farm or account is deleted.

    The record is already gone by the time this runs, so nothing here may undo
    or block that: without Dropbox credentials there is nothing to clean, and a
    photo Dropbox can't remove (unreachable, or already gone) is only logged.
    """
    if not is_configured():
        return
    for path in paths:
        if not path:
            continue
        try:
            delete(path)
        except (DropboxError, DropboxNotConfiguredError) as err:
            current_app.logger.warning("Could not delete %s from Dropbox: %s", path, err)


def reset_token_cache() -> None:
    """For tests: forget any cached access token."""
    global _cached_token, _cached_expiry
    with _lock:
        _cached_token, _cached_expiry = None, 0.0
