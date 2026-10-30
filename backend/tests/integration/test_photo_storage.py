"""Tree and leaf photographs live in Dropbox (thesis 2.4.2); the server only
issues short-lived upload tokens, stores paths, and redirects to temporary
download links. Dropbox itself is stubbed here -- no test talks to the network.
"""
import io
import json
import urllib.error

import pytest

from app.services import dropbox_service
from tests.legacy_roaster import legacy_roaster_token

_OWNER = {"first_name": "Robe", "last_name": "Abadecio", "email": "robe@samcis.test", "password": "hunter2222", "type": "farm_owner"}
_ROASTER = {"first_name": "Aisley", "last_name": "Ragel", "email": "aisley@samcis.test", "password": "hunter2222", "type": "coffee_roaster"}


def _token(client, user):
    # Roasters can no longer register; an existing roaster account is made directly
    if user.get("type") == "coffee_roaster":
        return legacy_roaster_token(user)
    return client.post("/api/auth/register", json=user).get_json()["access_token"]


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def _farm(client, token, **body):
    return client.post("/api/farms", json={"name": "Highland Farm", **body}, headers=_headers(token)).get_json()


def _tree_body(**extra):
    return {"name": "Arabica 1", "type": "arabica", "date_planted": "2025-01-01", "lat": 16.4, "lng": 120.6, **extra}


@pytest.fixture
def dropbox(monkeypatch):
    """Dropbox answering successfully, recording what it was asked for."""
    calls = {"links": []}
    monkeypatch.setattr(dropbox_service, "get_access_token", lambda: ("short-lived-token", 14100))

    def link(path):
        calls["links"].append(path)
        return f"https://dl.dropboxusercontent.test{path}"

    monkeypatch.setattr(dropbox_service, "temporary_link", link)
    return calls


# --- the upload session a phone gets ---------------------------------------


def test_an_owner_gets_a_short_lived_token_and_their_farms_folder(client, dropbox):
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)

    response = client.post(f"/api/farms/{farm['farm_id']}/photo-upload-sessions", headers=_headers(owner))

    assert response.status_code == 200
    assert response.get_json() == {
        "access_token": "short-lived-token",
        "expires_in": 14100,
        "upload_url": "https://content.dropboxapi.com/2/files/upload",
        "folder": f"/farms/{farm['farm_id']}",
    }


def test_upload_sessions_are_owner_only_and_per_farm(client, dropbox):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    other_owner = _token(client, {**_OWNER, "email": "someone.else@samcis.test"})
    farm = _farm(client, owner)
    url = f"/api/farms/{farm['farm_id']}/photo-upload-sessions"

    assert client.post(url).status_code == 401
    assert client.post(url, headers=_headers(roaster)).status_code == 403  # roasters only view
    assert client.post(url, headers=_headers(other_owner)).status_code == 404  # someone else's farm


def test_upload_session_says_so_when_dropbox_is_not_configured(client, app):
    for key in ("DROPBOX_APP_KEY", "DROPBOX_APP_SECRET", "DROPBOX_REFRESH_TOKEN"):
        app.config[key] = None
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)

    response = client.post(f"/api/farms/{farm['farm_id']}/photo-upload-sessions", headers=_headers(owner))

    assert response.status_code == 503
    assert response.get_json()["error"] == "photo_storage_not_configured"


def test_upload_session_reports_dropbox_being_down(client, monkeypatch):
    def down():
        raise dropbox_service.DropboxError("Could not reach Dropbox")

    monkeypatch.setattr(dropbox_service, "get_access_token", down)
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)

    response = client.post(f"/api/farms/{farm['farm_id']}/photo-upload-sessions", headers=_headers(owner))

    assert response.status_code == 502


# --- saving the paths with a tree ------------------------------------------


def test_a_tree_keeps_its_photo_paths_and_exposes_urls_not_paths(client, dropbox):
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)
    fid = farm["farm_id"]

    created = client.post(
        f"/api/farms/{fid}/coffee-trees",
        json=_tree_body(tree_photo_path=f"/farms/{fid}/tree-1.jpg", leaf_photo_path=f"/farms/{fid}/leaf-1.jpg"),
        headers=_headers(owner),
    ).get_json()

    assert created["treePhotoUrl"].startswith(f"/api/coffee-trees/{created['id']}/photos/tree?v=")
    assert created["leafPhotoUrl"].startswith(f"/api/coffee-trees/{created['id']}/photos/leaf?v=")
    assert "tree_photo_path" not in created and f"/farms/{fid}" not in json.dumps(created)


def test_retaking_a_photo_replaces_it_and_changes_its_url(client, dropbox):
    # Thesis Figure 15: editing a documented plant includes retaking its photos
    owner = _token(client, _OWNER)
    fid = _farm(client, owner)["farm_id"]
    tree = client.post(
        f"/api/farms/{fid}/coffee-trees",
        json=_tree_body(tree_photo_path=f"/farms/{fid}/tree-1.jpg", leaf_photo_path=f"/farms/{fid}/leaf-1.jpg"),
        headers=_headers(owner),
    ).get_json()

    edited = client.patch(
        f"/api/farms/{fid}/coffee-trees/{tree['id']}",
        json={"leaf_photo_path": f"/farms/{fid}/leaf-2.jpg"},
        headers=_headers(owner),
    ).get_json()

    # A new URL, so the phone can't keep showing the old photo from its cache
    assert edited["leafPhotoUrl"] != tree["leafPhotoUrl"]
    assert edited["treePhotoUrl"] == tree["treePhotoUrl"]  # the photo not retaken is untouched

    client.get(edited["leafPhotoUrl"], headers=_headers(owner))
    assert dropbox["links"][-1] == f"/farms/{fid}/leaf-2.jpg"


def test_a_retaken_photo_must_be_in_the_farms_own_folder(client, dropbox):
    owner = _token(client, _OWNER)
    fid = _farm(client, owner)["farm_id"]
    tree = client.post(f"/api/farms/{fid}/coffee-trees", json=_tree_body(), headers=_headers(owner)).get_json()

    response = client.patch(
        f"/api/farms/{fid}/coffee-trees/{tree['id']}",
        json={"tree_photo_path": "/farms/999/tree.jpg"},
        headers=_headers(owner),
    )

    assert response.status_code == 400
    assert "tree_photo_path" in response.get_json()["details"]


def test_a_tree_without_photos_has_no_photo_urls(client):
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)

    created = client.post(f"/api/farms/{farm['farm_id']}/coffee-trees", json=_tree_body(), headers=_headers(owner)).get_json()

    assert created["treePhotoUrl"] is None and created["leafPhotoUrl"] is None


@pytest.mark.parametrize(
    "path",
    ["/farms/999/tree.jpg", "/other-app/file.jpg", "/farms/1/../2/tree.jpg", "/farms/1/", "tree.jpg", "/farms/1/" + "a" * 500],
)
def test_photo_paths_outside_the_farms_folder_are_rejected(client, dropbox, path):
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)
    assert farm["farm_id"] == 1

    response = client.post(f"/api/farms/1/coffee-trees", json=_tree_body(leaf_photo_path=path), headers=_headers(owner))

    assert response.status_code == 400
    assert client.get("/api/farms/1/coffee-trees", headers=_headers(owner)).get_json() == []


# --- viewing a photo -------------------------------------------------------


def _tree_with_photos(client, owner, fid, roaster_emails=()):
    return client.post(
        f"/api/farms/{fid}/coffee-trees",
        json=_tree_body(tree_photo_path=f"/farms/{fid}/tree-1.jpg"),
        headers=_headers(owner),
    ).get_json()


def test_the_owner_is_sent_to_a_temporary_link_and_an_old_grant_is_not(client, db, dropbox):
    from app.models import FarmUser, User

    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner)
    roaster_id = User.query.filter_by(email=_ROASTER["email"]).one().user_id
    db.session.add(FarmUser(farm_id=farm["farm_id"], user_id=roaster_id, permissions=FarmUser.VIEW))
    db.session.commit()
    tree = _tree_with_photos(client, owner, farm["farm_id"])

    response = client.get(tree["treePhotoUrl"], headers=_headers(owner))
    assert response.status_code == 302
    assert response.headers["Location"] == f"https://dl.dropboxusercontent.test/farms/{farm['farm_id']}/tree-1.jpg"

    # A grant from when farms were shared no longer opens the photo to that
    # signed-in roaster account (without signing in it is public, see below)
    assert client.get(tree["treePhotoUrl"], headers=_headers(roaster)).status_code == 404


def test_a_roaster_without_access_cannot_see_the_photo_or_tell_it_exists(client, dropbox):
    owner = _token(client, _OWNER)
    roaster = _token(client, _ROASTER)
    farm = _farm(client, owner)  # not shared
    tree = _tree_with_photos(client, owner, farm["farm_id"])

    assert client.get(tree["treePhotoUrl"], headers=_headers(roaster)).status_code == 404
    assert dropbox["links"] == []  # never even asked Dropbox


def test_a_photo_that_was_never_uploaded_or_an_unknown_kind_is_404(client, dropbox):
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)
    tree = _tree_with_photos(client, owner, farm["farm_id"])  # tree photo only, no leaf

    assert client.get(f"/api/coffee-trees/{tree['id']}/photos/leaf", headers=_headers(owner)).status_code == 404
    assert client.get(f"/api/coffee-trees/{tree['id']}/photos/root", headers=_headers(owner)).status_code == 404
    assert client.get("/api/coffee-trees/9999/photos/tree", headers=_headers(owner)).status_code == 404


def test_a_guest_sees_tree_photos_without_signing_in(client, dropbox):
    # Thesis Table 8: a roaster views tree profiles and photographs without logging in.
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)
    tree = _tree_with_photos(client, owner, farm["farm_id"])

    listed = client.get(f"/api/farms/{farm['farm_id']}/coffee-trees").get_json()
    assert listed[0]["treePhotoUrl"] == tree["treePhotoUrl"]

    response = client.get(tree["treePhotoUrl"])
    assert response.status_code == 302
    assert response.headers["Location"] == f"https://dl.dropboxusercontent.test/farms/{farm['farm_id']}/tree-1.jpg"
    assert client.get("/api/coffee-trees/9999/photos/tree").status_code == 404


def test_viewing_a_photo_reports_dropbox_being_down(client, monkeypatch, dropbox):
    owner = _token(client, _OWNER)
    farm = _farm(client, owner)
    tree = _tree_with_photos(client, owner, farm["farm_id"])

    def down(path):
        raise dropbox_service.DropboxError("Dropbox returned 500")

    monkeypatch.setattr(dropbox_service, "temporary_link", down)

    assert client.get(tree["treePhotoUrl"], headers=_headers(owner)).status_code == 502


# --- the Dropbox client itself (urlopen stubbed) ---------------------------


class _FakeResponse(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


@pytest.fixture
def http(monkeypatch, app):
    """Stub urlopen; `http.replies` is consumed one per request, `http.requests` records them."""
    for key, value in {"DROPBOX_APP_KEY": "the-key", "DROPBOX_APP_SECRET": "the-secret", "DROPBOX_REFRESH_TOKEN": "the-refresh"}.items():
        app.config[key] = value
    dropbox_service.reset_token_cache()

    class Stub:
        replies: list = []
        requests: list = []

    def urlopen(request, timeout=None):
        Stub.requests.append(request)
        reply = Stub.replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return _FakeResponse(json.dumps(reply).encode())

    Stub.replies, Stub.requests = [], []
    monkeypatch.setattr(dropbox_service.urllib.request, "urlopen", urlopen)
    yield Stub
    dropbox_service.reset_token_cache()


def test_the_access_token_is_minted_from_the_refresh_token_and_reused(app, http):
    http.replies = [{"access_token": "abc", "expires_in": 14400}]

    with app.app_context():
        first = dropbox_service.get_access_token()
        second = dropbox_service.get_access_token()

    assert first[0] == second[0] == "abc"
    assert 14000 < first[1] <= 14100  # 4h minus the safety margin
    assert len(http.requests) == 1  # second call came from the cache
    sent = http.requests[0]
    assert sent.full_url == "https://api.dropboxapi.com/oauth2/token"
    assert b"grant_type=refresh_token" in sent.data and b"refresh_token=the-refresh" in sent.data
    assert b"client_id=the-key" in sent.data and b"client_secret=the-secret" in sent.data


def test_an_expired_access_token_is_replaced(app, http, monkeypatch):
    clock = [1000.0]
    monkeypatch.setattr(dropbox_service.time, "monotonic", lambda: clock[0])
    http.replies = [{"access_token": "first", "expires_in": 14400}, {"access_token": "second", "expires_in": 14400}]

    with app.app_context():
        assert dropbox_service.get_access_token()[0] == "first"
        clock[0] += 14400  # past the (margin-shortened) expiry
        assert dropbox_service.get_access_token()[0] == "second"


def test_a_temporary_link_asks_dropbox_for_that_path_with_a_bearer_token(app, http):
    http.replies = [{"access_token": "abc", "expires_in": 14400}, {"link": "https://dl.test/x.jpg"}]

    with app.app_context():
        assert dropbox_service.temporary_link("/farms/1/tree.jpg") == "https://dl.test/x.jpg"

    request = http.requests[1]
    assert request.full_url == "https://api.dropboxapi.com/2/files/get_temporary_link"
    assert request.get_header("Authorization") == "Bearer abc"
    assert json.loads(request.data) == {"path": "/farms/1/tree.jpg"}


def test_dropbox_errors_become_dropbox_error(app, http):
    http.replies = [urllib.error.HTTPError("u", 400, "bad", {}, None)]
    with app.app_context(), pytest.raises(dropbox_service.DropboxError):
        dropbox_service.get_access_token()

    http.replies = [urllib.error.URLError("no route")]
    with app.app_context(), pytest.raises(dropbox_service.DropboxError):
        dropbox_service.get_access_token()


def test_no_credentials_means_not_configured(app):
    for key in ("DROPBOX_APP_KEY", "DROPBOX_APP_SECRET", "DROPBOX_REFRESH_TOKEN"):
        app.config[key] = None
    dropbox_service.reset_token_cache()

    with app.app_context(), pytest.raises(dropbox_service.DropboxNotConfiguredError):
        dropbox_service.get_access_token()
