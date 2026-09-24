"""Slows down password guessing now that the server is reachable from the
internet (the admin console, through the tunnel).

Counts *failed* logins over a sliding window, two ways:
- per account email, so one account can't be guessed at quickly from many
  places. A success clears that account's count.
- per client, so one client can't spray guesses across many accounts.

Behind the Cloudflare tunnel every request reaches Flask from cloudflared on
the same machine, so the client is the address Cloudflare forwards in
CF-Connecting-IP. Without the tunnel (the LAN), it's the socket address.

Kept in memory: Waitress runs one process, and a restart simply resets the
counts. One instance per app (see create_app), so tests don't share counts.
"""
import threading
import time
from collections import defaultdict, deque

WINDOW_SECONDS = 15 * 60
MAX_FAILURES_PER_EMAIL = 5
MAX_FAILURES_PER_CLIENT = 20


class LoginThrottle:
    def __init__(self, clock=time.monotonic):
        self._clock = clock
        self._lock = threading.Lock()
        self._by_email: dict[str, deque] = defaultdict(deque)
        self._by_client: dict[str, deque] = defaultdict(deque)

    def retry_after(self, email: str, client: str) -> int:
        """Seconds until this email/client may try again; 0 when allowed now."""
        now = self._clock()
        with self._lock:
            waits = [
                self._wait(self._by_email, email.lower(), MAX_FAILURES_PER_EMAIL, now),
                self._wait(self._by_client, client, MAX_FAILURES_PER_CLIENT, now),
            ]
        return max(waits)

    def record_failure(self, email: str, client: str) -> None:
        now = self._clock()
        with self._lock:
            self._by_email[email.lower()].append(now)
            self._by_client[client].append(now)

    def record_success(self, email: str) -> None:
        with self._lock:
            self._by_email.pop(email.lower(), None)

    def _wait(self, table: dict, key: str, limit: int, now: float) -> int:
        failures = table.get(key)
        if not failures:
            return 0
        while failures and now - failures[0] >= WINDOW_SECONDS:
            failures.popleft()
        if not failures:
            table.pop(key, None)
            return 0
        if len(failures) < limit:
            return 0
        # Allowed again once the oldest failure that still counts ages out
        return max(1, int(failures[-limit] + WINDOW_SECONDS - now) + 1)
