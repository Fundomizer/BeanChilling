"""Locks a suspended account out on its very next request, not just at login.

A token stays valid until it expires (an hour for access tokens, 30 days for
refresh tokens), so checking `is_active` only in authenticate() would let a
suspended user with a remembered session carry on for weeks. Rejecting every
token that belongs to an inactive or deleted account closes that: the app's
next call gets a 401, its token refresh is refused the same way, and the user
lands on Login, where authenticate() says the account is suspended.

Costs one primary-key lookup per authenticated request.
"""
from flask import jsonify

from app.extensions import db, jwt
from app.models import User


def register_account_status_check(app):
    @jwt.token_in_blocklist_loader
    def reject_suspended_accounts(_jwt_header, jwt_payload) -> bool:
        user = db.session.get(User, int(jwt_payload["sub"]))
        return user is None or not user.is_active

    @jwt.revoked_token_loader
    def account_suspended(_jwt_header, _jwt_payload):
        return jsonify({"error": "account_suspended"}), 401
