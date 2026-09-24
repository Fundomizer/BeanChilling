"""serve.py must never run the server on the public development secrets."""
import serve
from app.config import DEV_JWT_SECRET_KEY, DEV_SECRET_KEY, Config


def test_generates_and_saves_real_secrets_when_only_the_dev_ones_exist(tmp_path, monkeypatch):
    env_local = tmp_path / ".env.local"
    env_local.write_text("DROPBOX_APP_KEY=abc", encoding="ascii")  # no trailing newline
    monkeypatch.setattr(serve, "ENV_LOCAL_PATH", env_local)
    monkeypatch.setattr(Config, "SECRET_KEY", DEV_SECRET_KEY)
    monkeypatch.setattr(Config, "JWT_SECRET_KEY", DEV_JWT_SECRET_KEY)

    serve.ensure_real_secrets()

    assert Config.SECRET_KEY != DEV_SECRET_KEY
    assert Config.JWT_SECRET_KEY != DEV_JWT_SECRET_KEY
    saved = env_local.read_bytes()
    assert not saved.startswith(b"\xef\xbb\xbf")
    lines = saved.decode("ascii").splitlines()
    assert lines[0] == "DROPBOX_APP_KEY=abc"
    assert f"SECRET_KEY={Config.SECRET_KEY}" in lines
    assert f"JWT_SECRET_KEY={Config.JWT_SECRET_KEY}" in lines


def test_leaves_real_secrets_alone(tmp_path, monkeypatch):
    env_local = tmp_path / ".env.local"
    monkeypatch.setattr(serve, "ENV_LOCAL_PATH", env_local)
    monkeypatch.setattr(Config, "SECRET_KEY", "already-real")
    monkeypatch.setattr(Config, "JWT_SECRET_KEY", "also-already-real")

    serve.ensure_real_secrets()

    assert Config.JWT_SECRET_KEY == "also-already-real"
    assert not env_local.exists()


def test_the_app_no_longer_serves_its_own_source(client):
    assert client.get("/config.py").status_code == 404
    assert client.get("/__init__.py").status_code == 404
