"""Unit tests for request validation (thesis section 2.5.1: "account type
logic, checking that Farm Owner, Coffee Roaster, and System Administrator
accounts are assigned the correct permissions at registration"). This is
the validation half of that -- confirming System Administrator is rejected
at the point of registration, before it ever reaches auth_service.
"""
import pytest
from marshmallow import ValidationError

from app.schemas.auth_schema import LoginSchema, RegisterSchema

_VALID_REGISTRATION = {
    "first_name": "Robe",
    "last_name": "Abadecio",
    "email": "robe@samcis.test",
    "password": "hunter2222",
    "type": "farm_owner",
}


def test_register_schema_accepts_a_farm_owner():
    data = RegisterSchema().load({**_VALID_REGISTRATION, "type": "farm_owner"})
    assert data["type"] == "farm_owner"


def test_register_schema_rejects_a_coffee_roaster():
    # Roasters browse every farm without an account (the paper's update)
    with pytest.raises(ValidationError):
        RegisterSchema().load({**_VALID_REGISTRATION, "type": "coffee_roaster"})


def test_register_schema_rejects_system_administrator():
    with pytest.raises(ValidationError):
        RegisterSchema().load({**_VALID_REGISTRATION, "type": "system_administrator"})


def test_register_schema_rejects_an_unknown_role():
    with pytest.raises(ValidationError):
        RegisterSchema().load({**_VALID_REGISTRATION, "type": "both"})


def test_register_schema_rejects_a_short_password():
    with pytest.raises(ValidationError):
        RegisterSchema().load({**_VALID_REGISTRATION, "password": "short"})


def test_register_schema_rejects_a_malformed_email():
    with pytest.raises(ValidationError):
        RegisterSchema().load({**_VALID_REGISTRATION, "email": "not-an-email"})


@pytest.mark.parametrize("missing_field", ["first_name", "last_name", "email", "password", "type"])
def test_register_schema_requires_every_field(missing_field):
    payload = {k: v for k, v in _VALID_REGISTRATION.items() if k != missing_field}
    with pytest.raises(ValidationError):
        RegisterSchema().load(payload)


def test_login_schema_requires_email_and_password():
    with pytest.raises(ValidationError):
        LoginSchema().load({"email": "robe@samcis.test"})


def test_login_schema_accepts_a_well_formed_payload():
    data = LoginSchema().load({"email": "robe@samcis.test", "password": "hunter2222"})
    assert data == {"email": "robe@samcis.test", "password": "hunter2222"}
