"""Gaps found when the app was checked against the paper (Nov 9):
the documentation date can be corrected and keeps the day the tree was
documented (2.3), the administrator can view every tree profile and perform
backups (Table 8, Objective 6), and the leaf check returns both varieties'
scores.
"""
import gzip
import json
from datetime import date, timedelta

_OWNER = {
    "first_name": "Robe",
    "last_name": "Abadecio",
    "email": "owner@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}
_TREE = {"type": "arabica", "date_planted": "2022-08-04", "lat": 16.4023, "lng": 120.5960}


def _h(token):
    return {"Authorization": f"Bearer {token}"}


def _owner_with_farm(client):
    token = client.post("/api/auth/register", json=_OWNER).get_json()["access_token"]
    farm_id = client.post("/api/farms", json={"name": "SAMCIS Plantation"}, headers=_h(token)).get_json()["farm_id"]
    return token, farm_id


def _admin_token(app, client, email="admin@samcis.test"):
    app.test_cli_runner().invoke(
        args=["create-admin", "--first-name", "System", "--last-name", "Admin",
              "--email", email, "--password", "adminpass1"],
        input="adminpass1\n",
    )
    response = client.post("/api/admin/auth/login", json={"email": email, "password": "adminpass1"})
    return response.get_json()["access_token"]


# --- Documentation date (paper 2.3) -------------------------------------------

def test_new_tree_defaults_to_today(client):
    token, farm_id = _owner_with_farm(client)
    body = client.post(f"/api/farms/{farm_id}/coffee-trees", json=_TREE, headers=_h(token)).get_json()
    assert body["dateDocumented"] == date.today().isoformat()


def test_tree_saved_offline_keeps_the_day_it_was_documented(client):
    token, farm_id = _owner_with_farm(client)
    three_days_ago = (date.today() - timedelta(days=3)).isoformat()
    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees", json={**_TREE, "date_documented": three_days_ago}, headers=_h(token)
    )
    assert response.status_code == 201
    assert response.get_json()["dateDocumented"] == three_days_ago


def test_owner_can_correct_the_documentation_date(client):
    token, farm_id = _owner_with_farm(client)
    tree_id = client.post(f"/api/farms/{farm_id}/coffee-trees", json=_TREE, headers=_h(token)).get_json()["id"]
    response = client.patch(
        f"/api/farms/{farm_id}/coffee-trees/{tree_id}", json={"date_documented": "2026-01-15"}, headers=_h(token)
    )
    assert response.status_code == 200
    assert response.get_json()["dateDocumented"] == "2026-01-15"


def test_documentation_date_cannot_be_in_the_future(client):
    token, farm_id = _owner_with_farm(client)
    next_week = (date.today() + timedelta(days=7)).isoformat()
    response = client.post(
        f"/api/farms/{farm_id}/coffee-trees", json={**_TREE, "date_documented": next_week}, headers=_h(token)
    )
    assert response.status_code == 400
    assert "date_documented" in response.get_json()["details"]


# --- Admin: every tree profile (Table 8, Objective 6) -------------------------

def test_admin_sees_every_tree_profile_on_a_farm(app, client):
    token, farm_id = _owner_with_farm(client)
    client.post(f"/api/farms/{farm_id}/coffee-trees", json=_TREE, headers=_h(token))
    client.post(f"/api/farms/{farm_id}/coffee-trees", json={**_TREE, "type": "robusta"}, headers=_h(token))
    admin = _admin_token(app, client)

    response = client.get(f"/api/admin/management/farms/{farm_id}/trees", headers=_h(admin))

    assert response.status_code == 200
    trees = response.get_json()["trees"]
    assert sorted(t["type"] for t in trees) == ["arabica", "robusta"]
    assert all(t["qr_code"] == f"TREE-{t['tree_id']}" for t in trees)
    assert all(t["date_documented"] for t in trees)
    assert all(t["display_id"] and t["display_id"].endswith("001") for t in trees)
    assert all("address" in t and "notes" in t for t in trees)


def test_admin_tree_list_for_a_missing_farm_is_404(app, client):
    admin = _admin_token(app, client)
    assert client.get("/api/admin/management/farms/999/trees", headers=_h(admin)).status_code == 404


def test_farm_owner_cannot_use_the_admin_tree_list(client):
    token, farm_id = _owner_with_farm(client)
    assert client.get(f"/api/admin/management/farms/{farm_id}/trees", headers=_h(token)).status_code == 403


# --- Admin: backups (Table 8) --------------------------------------------------

def test_admin_can_create_list_and_download_a_backup(app, client, tmp_path):
    app.config["BACKUP_DIR"] = str(tmp_path)
    token, farm_id = _owner_with_farm(client)
    client.post(f"/api/farms/{farm_id}/coffee-trees", json=_TREE, headers=_h(token))
    admin = _admin_token(app, client)

    created = client.post("/api/admin/system/backups", headers=_h(admin))
    assert created.status_code == 201
    name = created.get_json()["name"]

    listed = client.get("/api/admin/system/backups", headers=_h(admin)).get_json()["backups"]
    assert [b["name"] for b in listed] == [name]
    assert listed[0]["size_bytes"] > 0

    download = client.get(f"/api/admin/system/backups/{name}", headers=_h(admin))
    assert download.status_code == 200
    payload = json.loads(gzip.decompress(download.data))
    assert payload["format"] == "beanchilling-backup/1"
    assert payload["row_counts"]["coffee_tree"] == 1
    assert payload["tables"]["farm"][0]["name"] == "SAMCIS Plantation"


def test_backup_download_only_serves_backup_files(app, client, tmp_path):
    app.config["BACKUP_DIR"] = str(tmp_path)
    (tmp_path / "secrets.txt").write_text("nope")
    admin = _admin_token(app, client)
    assert client.get("/api/admin/system/backups/secrets.txt", headers=_h(admin)).status_code == 404
    assert client.get("/api/admin/system/backups/..%2Fsecrets.txt", headers=_h(admin)).status_code == 404


def test_farm_owner_cannot_make_backups(app, client, tmp_path):
    app.config["BACKUP_DIR"] = str(tmp_path)
    token, _ = _owner_with_farm(client)
    assert client.post("/api/admin/system/backups", headers=_h(token)).status_code == 403
    assert list(tmp_path.iterdir()) == []
