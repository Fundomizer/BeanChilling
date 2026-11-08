"""Unit tests for scripts/publish_tunnel_url.py's URL-extraction and Gist
push logic. Nothing here launches a real cloudflared process or calls the
real GitHub API."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / "scripts"))

import publish_tunnel_url as script  # noqa: E402


def test_finds_a_trycloudflare_url_in_a_line_of_cloudflared_output():
    line = "2026-09-25T12:00:00Z INF |  https://ment-adapters-nirvana-believed.trycloudflare.com  |\n"

    assert script.find_tunnel_url(line) == "https://ment-adapters-nirvana-believed.trycloudflare.com"


def test_ignores_lines_with_no_url():
    assert script.find_tunnel_url("2026-09-25T12:00:00Z INF Starting tunnel\n") is None


def test_stable_raw_url_strips_the_commit_hash_github_pins_it_to():
    # The exact shape the GitHub API returns -- .../raw/<commit-hash>/<filename>
    pinned = "https://gist.githubusercontent.com/x/new-gist-id/raw/f5a40b396b8f7f6ce8cbf3480b5eeae0210c8707/beanchilling-tunnel.json"

    assert script._stable_raw_url(pinned) == "https://gist.githubusercontent.com/x/new-gist-id/raw/beanchilling-tunnel.json"


def test_publish_creates_a_gist_the_first_time(monkeypatch):
    calls = []

    def fake_request(method, path, token, body=None):
        calls.append((method, path, token, body))
        return {"id": "new-gist-id", "files": {script.GIST_FILENAME: {"raw_url": "https://gist.githubusercontent.com/x/new-gist-id/raw/abc123commit/beanchilling-tunnel.json"}}}

    monkeypatch.setattr(script, "_github_request", fake_request)

    gist_id, raw_url = script.publish("tok", None, "https://a.trycloudflare.com")

    assert gist_id == "new-gist-id"
    assert calls[0][:2] == ("POST", "/gists")
    assert raw_url == "https://gist.githubusercontent.com/x/new-gist-id/raw/beanchilling-tunnel.json"


def test_publish_updates_an_existing_gist(monkeypatch):
    calls = []

    def fake_request(method, path, token, body=None):
        calls.append((method, path, token, body))
        return {"files": {script.GIST_FILENAME: {"raw_url": "https://gist.githubusercontent.com/x/existing/raw/def456commit/beanchilling-tunnel.json"}}}

    monkeypatch.setattr(script, "_github_request", fake_request)

    gist_id, raw_url = script.publish("tok", "existing", "https://b.trycloudflare.com")

    assert gist_id == "existing"
    assert raw_url == "https://gist.githubusercontent.com/x/existing/raw/beanchilling-tunnel.json"
    assert calls[0] == ("PATCH", "/gists/existing", "tok", calls[0][3])
    assert "https://b.trycloudflare.com" in calls[0][3]["files"][script.GIST_FILENAME]["content"]


def test_save_gist_id_appends_without_disturbing_existing_lines(tmp_path, monkeypatch):
    env_local = tmp_path / ".env.local"
    env_local.write_text("DROPBOX_APP_KEY=abc", encoding="ascii")  # no trailing newline, like serve.py's case
    monkeypatch.setattr(script, "ENV_LOCAL_PATH", env_local)

    script.save_gist_id("abc123")

    lines = env_local.read_text(encoding="ascii").splitlines()
    assert lines == ["DROPBOX_APP_KEY=abc", "GIST_ID=abc123"]


def test_run_and_publish_passes_output_through_and_publishes_once(monkeypatch, capsys):
    """A fake cloudflared: a real subprocess (python -c) whose stdout is
    read the same way the real one's would be, so this exercises the actual
    Popen/readline loop, not just a mock."""
    fake_cloudflared = [
        sys.executable, "-c",
        "import sys, time; "
        "print('INF Starting'); sys.stdout.flush(); "
        "print('INF |  https://fake.trycloudflare.com  |'); sys.stdout.flush(); "
        "print('INF Registered tunnel connection'); sys.stdout.flush()",
    ]
    real_popen = script.subprocess.Popen
    monkeypatch.setattr(script.subprocess, "Popen", lambda *a, **k: real_popen(fake_cloudflared, stdout=script.subprocess.PIPE, stderr=script.subprocess.STDOUT, text=True, bufsize=1))

    published = []
    monkeypatch.setattr(script, "publish", lambda token, gist_id, url: (published.append(url) or (gist_id or "created", "raw-url")))
    monkeypatch.setattr(script, "save_gist_id", lambda gist_id: None)

    exit_code = script.run_and_publish("tok", "existing-gist", "5000")

    assert exit_code == 0
    assert published == ["https://fake.trycloudflare.com"]
    assert "https://fake.trycloudflare.com" in capsys.readouterr().out


def _http_error(code):
    return script.urllib.error.HTTPError("https://api.github.com/gists/x", code, "error", {}, None)


def test_publish_with_retry_tries_again_after_a_network_or_certificate_error(monkeypatch):
    outcomes = [script.urllib.error.URLError("CERTIFICATE_VERIFY_FAILED"), _http_error(502), ("existing", "raw-url")]

    def fake_publish(token, gist_id, url):
        outcome = outcomes.pop(0)
        if isinstance(outcome, Exception):
            raise outcome
        return outcome

    monkeypatch.setattr(script, "publish", fake_publish)
    waits = []

    assert script.publish_with_retry("tok", "existing", "https://c.trycloudflare.com", sleep=waits.append) is True
    assert waits == list(script.RETRY_WAITS[:2])


def test_publish_with_retry_does_not_retry_a_rejected_token(monkeypatch):
    calls = []

    def fake_publish(token, gist_id, url):
        calls.append(url)
        raise _http_error(401)

    monkeypatch.setattr(script, "publish", fake_publish)

    assert script.publish_with_retry("bad", "existing", "https://d.trycloudflare.com", sleep=lambda s: None) is False
    assert len(calls) == 1


def test_publish_with_retry_gives_up_after_the_last_wait(monkeypatch, capsys):
    calls = []

    def fake_publish(token, gist_id, url):
        calls.append(url)
        raise script.urllib.error.URLError("offline")

    monkeypatch.setattr(script, "publish", fake_publish)

    assert script.publish_with_retry("tok", "existing", "https://e.trycloudflare.com", sleep=lambda s: None) is False
    assert len(calls) == len(script.RETRY_WAITS) + 1
    assert "https://e.trycloudflare.com" in capsys.readouterr().err


def test_github_requests_check_certificates_against_certifi(monkeypatch):
    import certifi

    used = []
    real = script.ssl.create_default_context
    monkeypatch.setattr(script.ssl, "create_default_context", lambda **k: used.append(k) or real(**k))

    script._ssl_context()

    assert used == [{"cafile": certifi.where()}]
