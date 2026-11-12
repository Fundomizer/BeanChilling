"""The usability-review fixes: deleting a harvest, the Excel export, optional
tree names and traits, the farm profile and the green-coffee estimate, the
Coffee farms filters, and roasters' inquiries."""
from io import BytesIO

from openpyxl import load_workbook

_OWNER = {
    "first_name": "Maria",
    "last_name": "Santos",
    "email": "maria@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}
_OTHER_OWNER = {**_OWNER, "first_name": "Juan", "email": "juan@samcis.test"}


def _token(client, user=_OWNER):
    return client.post("/api/auth/register", json=user).get_json()["access_token"]


def _headers(token):
    return {"Authorization": f"Bearer {token}"}


def _farm(client, token, **fields):
    body = {"name": "Pico Farm", "address": "Km 5, Pico, La Trinidad, Benguet", **fields}
    return client.post("/api/farms", json=body, headers=_headers(token)).get_json()


def _tree(client, token, farm_id, **fields):
    body = {"type": "arabica", "date_planted": "2021-06-15", "lat": 16.40, "lng": 120.59, **fields}
    return client.post(f"/api/farms/{farm_id}/coffee-trees", json=body, headers=_headers(token))


def _harvest(client, token, farm_id, day, kg):
    return client.post(
        "/api/harvests", json={"farm_id": farm_id, "harvest_date": day, "quantity": kg}, headers=_headers(token)
    ).get_json()


# Harvest delete

def test_owner_deletes_a_harvest_and_the_estimate_follows(client):
    token = _token(client)
    farm = _farm(client, token)
    _harvest(client, token, farm["farm_id"], "2024-05-01", 420)
    _harvest(client, token, farm["farm_id"], "2025-05-01", 500)
    typo = _harvest(client, token, farm["farm_id"], "2025-05-02", 3200)

    before = client.get(f"/api/farms/{farm['farm_id']}/harvest-summary").get_json()["estimate"]
    assert before["high_kg"] == 3700

    assert client.delete(f"/api/harvests/{typo['harvest_id']}", headers=_headers(token)).status_code == 204
    assert client.get(f"/api/harvests/{typo['harvest_id']}", headers=_headers(token)).status_code == 404

    after = client.get(f"/api/farms/{farm['farm_id']}/harvest-summary").get_json()["estimate"]
    assert (after["low_kg"], after["high_kg"]) == (420, 500)


def test_only_the_owner_can_delete_a_harvest(client):
    owner = _token(client)
    farm = _farm(client, owner)
    harvest = _harvest(client, owner, farm["farm_id"], "2025-05-01", 300)
    other = _token(client, _OTHER_OWNER)

    assert client.delete(f"/api/harvests/{harvest['harvest_id']}", headers=_headers(other)).status_code == 404
    assert client.delete(f"/api/harvests/{harvest['harvest_id']}").status_code == 401
    assert client.get(f"/api/harvests/{harvest['harvest_id']}", headers=_headers(owner)).status_code == 200


def test_deleting_twice_answers_not_found(client):
    # An offline delete sent again after a lost reply: the app treats 404 as done
    token = _token(client)
    farm = _farm(client, token)
    harvest = _harvest(client, token, farm["farm_id"], "2025-05-01", 300)

    assert client.delete(f"/api/harvests/{harvest['harvest_id']}", headers=_headers(token)).status_code == 204
    assert client.delete(f"/api/harvests/{harvest['harvest_id']}", headers=_headers(token)).status_code == 404


# Green coffee estimate

def test_estimate_gives_the_green_coffee_range(client):
    token = _token(client)
    farm = _farm(client, token)
    _harvest(client, token, farm["farm_id"], "2024-05-01", 420)
    _harvest(client, token, farm["farm_id"], "2025-05-01", 500)

    estimate = client.get(f"/api/farms/{farm['farm_id']}/harvest-summary").get_json()["estimate"]

    # 420 / 5.5 = 76 -> 70 and 500 / 5.5 = 91 -> 100 (rounded outward to 10 kg)
    assert (estimate["green_low_kg"], estimate["green_high_kg"]) == (70, 100)
    assert estimate["cherry_to_green_ratio"] == 5.5


# Trees: optional name and traits

def test_a_tree_needs_no_name_and_keeps_its_traits(client):
    token = _token(client)
    farm = _farm(client, token)

    created = _tree(
        client, token, farm["farm_id"],
        height_cm=180, canopy_cm=150, vigor="high", first_flowering_months=30,
        first_fruiting_months=36, yield_per_tree_kg=2.5, notes="Near the creek",
    )

    assert created.status_code == 201
    tree = created.get_json()
    assert tree["name"] is None
    assert tree["displayId"].endswith("-A001")
    assert (tree["heightCm"], tree["canopyCm"], tree["vigor"]) == (180, 150, "high")
    assert (tree["firstFloweringMonths"], tree["firstFruitingMonths"]) == (30, 36)
    assert (tree["yieldPerTreeKg"], tree["notes"]) == (2.5, "Near the creek")

    logs = client.get("/api/activity-logs", headers=_headers(token)).get_json()
    # Wording changed from "New plant added" (QA 2026-11-09, U11)
    assert any(log["title"] == f"New tree added - {tree['displayId']}" for log in logs)


def test_a_blank_tree_name_is_stored_as_none_and_traits_can_be_cleared(client):
    token = _token(client)
    farm = _farm(client, token)
    tree = _tree(client, token, farm["farm_id"], name="Mother tree", vigor="low").get_json()

    edited = client.patch(
        f"/api/farms/{farm['farm_id']}/coffee-trees/{tree['id']}",
        json={"name": "", "vigor": None},
        headers=_headers(token),
    ).get_json()

    assert edited["name"] is None
    assert edited["vigor"] is None


def test_tree_traits_are_validated(client):
    token = _token(client)
    farm = _farm(client, token)

    response = _tree(client, token, farm["farm_id"], vigor="enormous", height_cm=-5)

    assert response.status_code == 400
    assert set(response.get_json()["details"]) == {"vigor", "height_cm"}


# Farm profile

def test_roasters_see_the_farm_profile(client):
    token = _token(client)
    farm = _farm(
        client, token, varieties=["Typica", "Catimor"],
        processing_methods=["washed", "honey"],
    )

    for body in (
        client.get(f"/api/farms/{farm['farm_id']}").get_json(),
        client.get(f"/api/farms/info/{farm['farm_id']}").get_json(),
    ):
        assert "altitude" not in body
        assert body["varieties"] == ["Typica", "Catimor"]
        assert body["processing_methods"] == ["washed", "honey"]
        assert "for_sale" not in body


def test_unknown_processing_methods_are_refused(client):
    token = _token(client)

    response = client.post(
        "/api/farms", json={"name": "Bad", "processing_methods": ["boiled"]}, headers=_headers(token)
    )

    assert response.status_code == 400


# Coffee farms filters

def test_farm_list_filters(client):
    token = _token(client)
    pico = _farm(client, token, varieties=["Typica"])
    _tree(client, token, pico["farm_id"])
    _harvest(client, token, pico["farm_id"], "2024-04-20", 420)
    _harvest(client, token, pico["farm_id"], "2025-05-18", 500)
    sablan = _farm(client, token, name="Sablan Farm", address="Sablan, Benguet")
    _tree(client, token, sablan["farm_id"], type="robusta")

    def names(query):
        return [farm["name"] for farm in client.get(f"/api/farms?{query}").get_json()]

    assert names("") == ["Pico Farm", "Sablan Farm"]
    assert names("variety=arabica") == ["Pico Farm"]
    assert names("variety=Robusta") == ["Sablan Farm"]
    assert names("variety=typica") == ["Pico Farm"]
    assert names("municipality=sablan") == ["Sablan Farm"]
    # Pico's next harvest is estimated for about Apr 20 - May 18
    assert names("harvest_month=5") == ["Pico Farm"]
    assert names("harvest_month=9") == []


# Excel export

def test_owner_exports_the_farm_as_excel(client):
    token = _token(client)
    farm = _farm(client, token, varieties=["Typica"])
    _tree(client, token, farm["farm_id"], name="Mother tree", height_cm=180, leaf_attributes=["glossy_surface"])
    _tree(client, token, farm["farm_id"])
    _harvest(client, token, farm["farm_id"], "2025-05-01", 320)

    response = client.get(f"/api/farms/{farm['farm_id']}/export", headers=_headers(token))

    assert response.status_code == 200
    assert response.mimetype == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    assert f"{farm['code']}-beanchilling.xlsx" in response.headers["Content-Disposition"]
    workbook = load_workbook(BytesIO(response.data))
    assert workbook.sheetnames == ["Farm", "Trees", "Harvests"]

    trees = list(workbook["Trees"].values)
    assert trees[0][:3] == ("Tree ID", "Name", "Variety")
    assert len(trees) == 3
    assert trees[1][0] == f"{farm['code']}-A001"
    assert trees[1][1] == "Mother tree"
    assert trees[1][3] == 16.40 and trees[1][4] == 120.59
    assert "glossy surface" in trees[1]

    harvests = list(workbook["Harvests"].values)
    assert harvests[0][1] == "Time picked"
    assert harvests[1][2] == 320.0
    profile = dict(list(workbook["Farm"].values)[1:])
    assert "Coffee for sale" not in profile
    assert profile["Varieties"] == "Typica"


def test_export_is_owner_only(client):
    owner = _token(client)
    farm = _farm(client, owner)
    other = _token(client, _OTHER_OWNER)

    assert client.get(f"/api/farms/{farm['farm_id']}/export", headers=_headers(other)).status_code == 404
    assert client.get(f"/api/farms/{farm['farm_id']}/export").status_code == 401


# No in-app messages: roasters have no account and reach owners by the
# contact details on the farm page (paper, Table 8)


def test_there_is_no_in_app_messaging(client):
    owner = _token(client)
    farm = _farm(client, owner)

    sent = client.post(f"/api/farms/{farm['farm_id']}/inquiries", json={"name": "A", "contact": "a@b.test", "message": "Hi"})

    assert sent.status_code in (404, 405)
    assert client.get("/api/inquiries", headers=_headers(owner)).status_code == 404


def test_harvest_keeps_the_time_picked_and_rejects_future_dates(client):
    from datetime import date, timedelta

    token = _token(client)
    headers, farm = _headers(token), _farm(client, token)
    created = client.post("/api/harvests", headers=headers, json={
        "farm_id": farm["farm_id"], "harvest_date": date.today().isoformat(), "harvest_time": "09:15", "quantity": 180,
    })
    assert created.status_code == 201
    assert created.get_json()["harvest_time"] == "09:15"

    future = (date.today() + timedelta(days=5)).isoformat()
    rejected = client.post("/api/harvests", headers=headers, json={
        "farm_id": farm["farm_id"], "harvest_date": future, "quantity": 5,
    })
    assert rejected.status_code == 400
    assert "harvest_date" in rejected.get_json()["details"]


def test_tree_can_be_saved_without_a_planting_date(client):
    token = _token(client)
    farm = _farm(client, token)
    response = client.post(
        f"/api/farms/{farm['farm_id']}/coffee-trees",
        json={"type": "robusta", "lat": 16.40, "lng": 120.59},
        headers=_headers(token),
    )
    assert response.status_code == 201, response.get_json()


def test_an_owner_cannot_add_two_farms_with_the_same_name(client):
    token = _token(client)
    _farm(client, token, name="Oval Farm")
    again = client.post("/api/farms", json={"name": " oval farm ", "address": "Baguio"}, headers=_headers(token))
    assert again.status_code == 400
    assert "name" in again.get_json()["details"]
    # Another owner may use the name
    other = _token(client, _OTHER_OWNER)
    assert client.post("/api/farms", json={"name": "Oval Farm", "address": "Baguio"}, headers=_headers(other)).status_code == 201


def test_owner_exports_every_farm_in_one_workbook(client):
    from io import BytesIO
    from openpyxl import load_workbook

    token = _token(client)
    first = _farm(client, token, name="Oval Farm")
    second = _farm(client, token, name="Canteen Farm")
    _harvest(client, token, first["farm_id"], "2026-05-18", 320)
    _harvest(client, token, second["farm_id"], "2026-05-02", 210)

    response = client.get("/api/farms/export", headers=_headers(token))
    assert response.status_code == 200
    workbook = load_workbook(BytesIO(response.data))
    assert [row[0] for row in list(workbook["Farms"].values)[1:]] == ["Oval Farm", "Canteen Farm"]
    harvests = list(workbook["Harvests"].values)
    assert harvests[0][0] == "Farm"
    assert {(row[0], row[3]) for row in harvests[1:]} == {("Oval Farm", 320.0), ("Canteen Farm", 210.0)}


def test_blank_farm_names_and_off_map_trees_are_refused(client):
    token = _token(client)
    assert client.post("/api/farms", json={"name": "   ", "address": "x"}, headers=_headers(token)).status_code == 400
    farm = _farm(client, token)
    tree = client.post(
        f"/api/farms/{farm['farm_id']}/coffee-trees",
        json={"type": "arabica", "lat": 999, "lng": 120.5},
        headers=_headers(token),
    )
    assert tree.status_code == 400


def test_harvest_kg_per_variety_and_its_own_estimate(client):
    token = _token(client)
    farm = _farm(client, token)
    _tree(client, token, farm["farm_id"], type="arabica")
    _tree(client, token, farm["farm_id"], type="robusta", lat=16.4001)
    created = client.post("/api/harvests", headers=_headers(token), json={
        "farm_id": farm["farm_id"], "harvest_date": "2025-05-06", "arabica_kg": 60, "robusta_kg": 120,
    })
    assert created.status_code == 201
    body = created.get_json()
    assert (body["quantity"], body["arabica_kg"], body["robusta_kg"]) == (180.0, 60.0, 120.0)
    client.post("/api/harvests", headers=_headers(token), json={
        "farm_id": farm["farm_id"], "harvest_date": "2026-05-06", "arabica_kg": 80, "robusta_kg": 100,
    })

    summary = client.get(f"/api/farms/{farm['farm_id']}/harvest-summary").get_json()
    arabica, robusta = summary["by_variety"]["arabica"], summary["by_variety"]["robusta"]
    assert (arabica["estimate"]["low_kg"], arabica["estimate"]["high_kg"]) == (60, 80)
    assert (robusta["estimate"]["low_kg"], robusta["estimate"]["high_kg"]) == (100, 120)
    assert robusta["latest_harvest"]["quantity_kg"] == 100
