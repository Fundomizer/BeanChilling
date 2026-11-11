"""Deleting a tree, a farm or an account also removes its photos from Dropbox
(app/services/dropbox_service.delete_quietly). The clean-up runs after the
record is gone and is best effort: Dropbox being down, or not set up, never
blocks or undoes the delete. Dropbox is faked here; nothing leaves the test."""
import pytest

from app.services import dropbox_service

_OWNER = {
    "first_name": "Test",
    "last_name": "Owner",
    "email": "photo.cleanup@example.test",
    "password": "hunter2222",
    "type": "farm_owner",
}


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def _owner(client):
    return client.post("/api/auth/register", json=_OWNER).get_json()["access_token"]


_farm_count = 0


def _farm(client, token):
    # One owner can't have two farms with the same name
    global _farm_count
    _farm_count += 1
    return client.post("/api/farms", json={"name": f"Test Farm {_farm_count}"}, headers=_headers(token)).get_json()["farm_id"]


def _tree(client, token, farm_id):
    body = {
        "name": "Test tree", "type": "arabica", "date_planted": "2025-01-01", "lat": 16.4, "lng": 120.6,
        "tree_photo_path": f"/farms/{farm_id}/tree-1.jpg", "leaf_photo_path": f"/farms/{farm_id}/leaf-1.jpg",
    }
    return client.post(f"/api/farms/{farm_id}/coffee-trees", json=body, headers=_headers(token)).get_json()["id"]


@pytest.fixture
def dropbox(monkeypatch, app):
    """Dropbox set up and answering; records every path it is asked to delete."""
    for key in ("DROPBOX_APP_KEY", "DROPBOX_APP_SECRET", "DROPBOX_REFRESH_TOKEN"):
        app.config[key] = "test-value"
    deleted: list[str] = []
    monkeypatch.setattr(dropbox_service, "delete", deleted.append)
    return deleted


def test_deleting_a_tree_removes_its_tree_and_leaf_photos(client, dropbox):
    owner = _owner(client)
    farm_id = _farm(client, owner)
    tree_id = _tree(client, owner, farm_id)

    assert client.delete(f"/api/farms/{farm_id}/coffee-trees/{tree_id}", headers=_headers(owner)).status_code == 204

    assert dropbox == [f"/farms/{farm_id}/tree-1.jpg", f"/farms/{farm_id}/leaf-1.jpg"]


def test_deleting_a_farm_removes_its_whole_photo_folder(client, dropbox):
    owner = _owner(client)
    farm_id = _farm(client, owner)
    _tree(client, owner, farm_id)

    assert client.delete(f"/api/farms/{farm_id}", headers=_headers(owner)).status_code == 204

    assert dropbox == [f"/farms/{farm_id}"]


def test_deleting_an_account_removes_each_of_its_farms_folders(client, dropbox):
    owner = _owner(client)
    first, second = _farm(client, owner), _farm(client, owner)

    response = client.delete("/api/users/me", json={"password": _OWNER["password"]}, headers=_headers(owner))

    assert response.status_code == 204
    assert sorted(dropbox) == sorted([f"/farms/{first}", f"/farms/{second}"])


def test_dropbox_being_down_does_not_block_the_delete(client, app, monkeypatch, caplog):
    for key in ("DROPBOX_APP_KEY", "DROPBOX_APP_SECRET", "DROPBOX_REFRESH_TOKEN"):
        app.config[key] = "test-value"

    def down(path):
        raise dropbox_service.DropboxError("Dropbox returned 500")

    monkeypatch.setattr(dropbox_service, "delete", down)
    owner = _owner(client)
    farm_id = _farm(client, owner)

    assert client.delete(f"/api/farms/{farm_id}", headers=_headers(owner)).status_code == 204
    assert client.get(f"/api/farms/{farm_id}", headers=_headers(owner)).status_code == 404
    assert "Could not delete" in caplog.text


def test_without_dropbox_set_up_nothing_is_asked_of_it(client, app, monkeypatch):
    for key in ("DROPBOX_APP_KEY", "DROPBOX_APP_SECRET", "DROPBOX_REFRESH_TOKEN"):
        app.config[key] = None
    asked: list[str] = []
    monkeypatch.setattr(dropbox_service, "delete", asked.append)
    owner = _owner(client)
    farm_id = _farm(client, owner)

    assert client.delete(f"/api/farms/{farm_id}", headers=_headers(owner)).status_code == 204
    assert asked == []


def test_the_delete_request_names_the_path_with_a_bearer_token(app, monkeypatch):
    sent = {}

    def request(url, *, body=None, headers=None, form=None):
        sent.update(url=url, body=body, headers=headers)
        return {}

    monkeypatch.setattr(dropbox_service, "get_access_token", lambda: ("short-lived", 100))
    monkeypatch.setattr(dropbox_service, "_request", request)

    dropbox_service.delete("/farms/7")

    assert sent == {
        "url": "https://api.dropboxapi.com/2/files/delete_v2",
        "body": {"path": "/farms/7"},
        "headers": {"Authorization": "Bearer short-lived"},
    }
