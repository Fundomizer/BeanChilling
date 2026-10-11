from flask import request

def _client_address() -> str:
    """
    Behind the Cloudflare tunnel every request comes from cloudflared on this
    machine, so use the visitor's address Cloudflare forwards instead.
    """
    return request.headers.get("CF-Connecting-IP") or request.remote_addr or "unknown"