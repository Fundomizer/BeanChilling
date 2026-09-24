from app.services.login_throttle import (
    MAX_FAILURES_PER_CLIENT,
    MAX_FAILURES_PER_EMAIL,
    WINDOW_SECONDS,
    LoginThrottle,
)


class FakeClock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


def test_an_account_is_blocked_after_too_many_failures_and_freed_when_the_window_passes():
    clock = FakeClock()
    throttle = LoginThrottle(clock)
    for _ in range(MAX_FAILURES_PER_EMAIL):
        assert throttle.retry_after("a@x.test", "1.1.1.1") == 0
        throttle.record_failure("a@x.test", "1.1.1.1")

    assert throttle.retry_after("A@X.test", "2.2.2.2") > 0  # any case, any client

    clock.now += WINDOW_SECONDS
    assert throttle.retry_after("a@x.test", "1.1.1.1") == 0


def test_a_success_clears_the_account_count():
    throttle = LoginThrottle(FakeClock())
    for _ in range(MAX_FAILURES_PER_EMAIL - 1):
        throttle.record_failure("a@x.test", "1.1.1.1")
    throttle.record_success("a@x.test")
    throttle.record_failure("a@x.test", "1.1.1.1")

    assert throttle.retry_after("a@x.test", "1.1.1.1") == 0


def test_one_client_spraying_many_accounts_is_blocked():
    throttle = LoginThrottle(FakeClock())
    for n in range(MAX_FAILURES_PER_CLIENT):
        throttle.record_failure(f"user{n}@x.test", "6.6.6.6")

    assert throttle.retry_after("someone-new@x.test", "6.6.6.6") > 0
    assert throttle.retry_after("someone-new@x.test", "7.7.7.7") == 0
