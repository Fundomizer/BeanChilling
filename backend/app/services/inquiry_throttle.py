"""Limits how many inquiries one client can send, since the form is public.
In memory and one instance per app, like login_throttle."""
import threading
import time
from collections import defaultdict, deque

WINDOW_SECONDS = 60 * 60
MAX_PER_CLIENT = 5


class InquiryThrottle:
    def __init__(self, clock=time.monotonic):
        self._clock = clock
        self._lock = threading.Lock()
        self._sent: dict[str, deque] = defaultdict(deque)

    def take(self, client: str) -> int:
        """Counts one inquiry from this client. Returns 0 when it may be sent,
        otherwise the seconds until it may send again (nothing is counted)."""
        now = self._clock()
        with self._lock:
            sent = self._sent[client]
            while sent and now - sent[0] >= WINDOW_SECONDS:
                sent.popleft()
            if len(sent) >= MAX_PER_CLIENT:
                return max(1, int(sent[0] + WINDOW_SECONDS - now) + 1)
            sent.append(now)
            return 0
