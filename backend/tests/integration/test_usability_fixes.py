"""The usability-review fixes: deleting a harvest, the Excel export, optional
tree names and traits, farm buying info and the green-coffee estimate, the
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
    assert tree["displayId"].endswith("-T001")
    assert (tree["heightCm"], tree["canopyCm"], tree["vigor"]) == (180, 150, "high")
    assert (tree["firstFloweringMonths"], tree["firstFruitingMonths"]) == (30, 36)
    assert (tree["yieldPerTreeKg"], tree["notes"]) == (2.5, "Near the creek")

    logs = client.get("/api/activity-logs", headers=_headers(token)).get_json()
    assert any(log["title"] == f"New plant added - {tree['displayId']}" for log in logs)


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


# Farm buying info

def test_roasters_see_the_farm_buying_info(client):
    token = _token(client)
    farm = _farm(
        client, token, altitude=1400, varieties=["Typica", "Catimor"],
        processing_methods=["washed", "honey"], for_sale=True,
    )

    for body in (
        client.get(f"/api/farms/{farm['farm_id']}").get_json(),
        client.get(f"/api/farms/info/{farm['farm_id']}").get_json(),
    ):
        assert body["altitude"] == 1400
        assert body["varieties"] == ["Typica", "Catimor"]
        assert body["processing_methods"] == ["washed", "honey"]
        assert body["for_sale"] is True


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
    farm = _farm(client, token, varieties=["Typica"], for_sale=True)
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
    assert trees[1][0] == f"{farm['code']}-T001"
    assert trees[1][1] == "Mother tree"
    assert trees[1][3] == 16.40 and trees[1][4] == 120.59
    assert "glossy surface" in trees[1]

    harvests = list(workbook["Harvests"].values)
    assert harvests[1][1] == 320.0
    profile = dict(list(workbook["Farm"].values)[1:])
    assert profile["Coffee for sale"] == "Yes"
    assert profile["Varieties"] == "Typica"


def test_export_is_owner_only(client):
    owner = _token(client)
    farm = _farm(client, owner)
    other = _token(client, _OTHER_OWNER)

    assert client.get(f"/api/farms/{farm['farm_id']}/export", headers=_headers(other)).status_code == 404
    assert client.get(f"/api/farms/{farm['farm_id']}/export").status_code == 401


# Inquiries

_INQUIRY = {"name": "Aisley Ragel", "contact": "aisley@roastery.test", "message": "Do you sell washed Typica?"}


def test_a_roaster_sends_an_inquiry_and_the_owner_reads_it(client):
    owner = _token(client)
    farm = _farm(client, owner)

    sent = client.post(f"/api/farms/{farm['farm_id']}/inquiries", json=_INQUIRY)

    assert sent.status_code == 201
    # Nothing about the owner comes back to the roaster
    assert sent.get_json() == {"sent": True}

    inbox = client.get("/api/inquiries", headers=_headers(owner)).get_json()
    assert len(inbox) == 1
    assert inbox[0]["message"] == _INQUIRY["message"]
    assert inbox[0]["farm_name"] == "Pico Farm"
    assert inbox[0]["read"] is False

    read = client.post(f"/api/inquiries/{inbox[0]['inquiry_id']}/read", headers=_headers(owner)).get_json()
    assert read["read"] is True

    logs = client.get("/api/activity-logs", headers=_headers(owner)).get_json()
    assert any(log["category"] == "inquiry" for log in logs)

    assert client.delete(f"/api/inquiries/{inbox[0]['inquiry_id']}", headers=_headers(owner)).status_code == 204
    assert client.get("/api/inquiries", headers=_headers(owner)).get_json() == []


def test_inquiries_are_private_to_the_farm_owner(client):
    owner = _token(client)
    farm = _farm(client, owner)
    client.post(f"/api/farms/{farm['farm_id']}/inquiries", json=_INQUIRY)
    inquiry_id = client.get("/api/inquiries", headers=_headers(owner)).get_json()[0]["inquiry_id"]
    other = _token(client, _OTHER_OWNER)

    assert client.get("/api/inquiries", headers=_headers(other)).get_json() == []
    assert client.post(f"/api/inquiries/{inquiry_id}/read", headers=_headers(other)).status_code == 404
    assert client.delete(f"/api/inquiries/{inquiry_id}", headers=_headers(other)).status_code == 404
    assert client.get("/api/inquiries").status_code == 401


def test_inquiries_are_validated(client):
    owner = _token(client)
    farm = _farm(client, owner)

    missing = client.post(f"/api/farms/{farm['farm_id']}/inquiries", json={"name": "A"})
    too_long = client.post(f"/api/farms/{farm['farm_id']}/inquiries", json={**_INQUIRY, "message": "x" * 1001})
    no_farm = client.post("/api/farms/9999/inquiries", json=_INQUIRY)

    assert missing.status_code == 400
    assert set(missing.get_json()["details"]) == {"contact", "message"}
    assert too_long.status_code == 400
    assert no_farm.status_code == 404


def test_inquiries_are_rate_limited_per_client(client):
    owner = _token(client)
    farm = _farm(client, owner)
    url = f"/api/farms/{farm['farm_id']}/inquiries"

    for _ in range(5):
        assert client.post(url, json=_INQUIRY).status_code == 201
    blocked = client.post(url, json=_INQUIRY)

    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0
    # Another client is not affected
    assert client.post(url, json=_INQUIRY, headers={"CF-Connecting-IP": "203.0.113.9"}).status_code == 201
