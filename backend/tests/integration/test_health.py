from app import create_app
from app.config import Config


def test_health_answers_without_a_token_or_database(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.get_json()["status"] == "ok"


def test_health_names_the_server_and_the_name_is_stable(client):
    first = client.get("/api/health").get_json()["server_id"]
    second = client.get("/api/health").get_json()["server_id"]

    assert first == second
    assert len(first) == 16


def test_health_does_not_reveal_the_signing_secret(client, app):
    server_id = client.get("/api/health").get_json()["server_id"]

    assert app.config["JWT_SECRET_KEY"] not in server_id


def test_servers_with_different_secrets_have_different_ids(client):
    other_config = type("OtherConfig", (Config,), {
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        "JWT_SECRET_KEY": "some-other-servers-jwt-secret-0123456789",
    })
    other_client = create_app(other_config).test_client()

    assert (
        client.get("/api/health").get_json()["server_id"]
        != other_client.get("/api/health").get_json()["server_id"]
    )
