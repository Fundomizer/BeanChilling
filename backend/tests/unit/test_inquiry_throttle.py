from app.services.inquiry_throttle import MAX_PER_CLIENT, WINDOW_SECONDS, InquiryThrottle


class _Clock:
    def __init__(self):
        self.now = 1000.0

    def __call__(self):
        return self.now


def test_allows_up_to_the_limit_then_waits_for_the_oldest_to_age_out():
    clock = _Clock()
    throttle = InquiryThrottle(clock)

    assert all(throttle.take("a") == 0 for _ in range(MAX_PER_CLIENT))
    assert throttle.take("a") == WINDOW_SECONDS + 1
    assert throttle.take("b") == 0

    clock.now += WINDOW_SECONDS
    assert throttle.take("a") == 0
