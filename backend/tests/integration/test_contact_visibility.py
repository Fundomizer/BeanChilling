"""The owner's "Show my email and phone number to roasters" setting
(thesis Table 8): stored on the account, and enforced by the server on the
public farm page, not only hidden by the app."""
_OWNER = {
    "first_name": "Maria",
    "last_name": "Santos",
    "email": "maria@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}


def _owner_with_farm(client):
    token = client.post("/api/auth/register", json=_OWNER).get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    client.patch("/api/users/me", json={"phone_number": "09123676767"}, headers=headers)
    farm = client.post("/api/farms", json={"name": "SAMCIS Coffee Plantation"}, headers=headers).get_json()
    return farm, headers


def test_contact_is_shown_by_default(client):
    farm, headers = _owner_with_farm(client)

    assert client.get("/api/users/me", headers=headers).get_json()["show_contact"] is True
    info = client.get(f"/api/farms/info/{farm['farm_id']}").get_json()
    assert info["owner_name"] == "Maria Santos"
    assert info["email"] == "maria@samcis.test"
    assert info["phone_number"] == "09123676767"
    assert info["show_contact"] is True


def test_hiding_contact_is_saved_and_the_public_page_leaves_it_out(client):
    farm, headers = _owner_with_farm(client)

    response = client.patch("/api/users/me", json={"show_contact": False}, headers=headers)
    assert response.status_code == 200
    assert response.get_json()["show_contact"] is False
    assert client.get("/api/users/me", headers=headers).get_json()["show_contact"] is False

    info = client.get(f"/api/farms/info/{farm['farm_id']}").get_json()
    assert info["owner_name"] == "Maria Santos"
    assert info["email"] is None
    assert info["phone_number"] is None
    assert info["show_contact"] is False
    # nothing else on the public farm endpoints carries the contact either
    assert "maria@samcis.test" not in client.get(f"/api/farms/{farm['farm_id']}").get_data(as_text=True)
    assert "maria@samcis.test" not in client.get("/api/farms").get_data(as_text=True)


def test_turning_contact_back_on_shows_it_again(client):
    farm, headers = _owner_with_farm(client)
    client.patch("/api/users/me", json={"show_contact": False}, headers=headers)

    client.patch("/api/users/me", json={"show_contact": True}, headers=headers)

    assert client.get(f"/api/farms/info/{farm['farm_id']}").get_json()["email"] == "maria@samcis.test"


def test_show_contact_must_be_true_or_false(client):
    _farm, headers = _owner_with_farm(client)

    response = client.patch("/api/users/me", json={"show_contact": "maybe"}, headers=headers)

    assert response.status_code == 400


def test_the_public_farm_page_carries_the_farm_code(client):
    # The roaster's Farm details shows "Farm name · CODE" and a code chip
    farm, _headers = _owner_with_farm(client)

    info = client.get(f"/api/farms/info/{farm['farm_id']}").get_json()
    assert info["code"] == farm["code"]
    assert info["code"]
