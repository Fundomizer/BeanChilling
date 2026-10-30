"""Unit tests for the dashboard's "Days Until Harvest" tile: the nearest
estimated harvest period across a user's farms (see harvest_estimate_service).
They exercise the pure date logic with a fixed `today`, not the real clock."""
from datetime import date

from app.services.dashboard_service import _days_until_harvest

TODAY = date(2026, 10, 30)


def test_counts_down_to_the_nearest_period_start():
    periods = [(date(2027, 4, 20), date(2027, 5, 18)), (date(2027, 1, 10), date(2027, 2, 1))]

    assert _days_until_harvest(periods, TODAY) == str((date(2027, 1, 10) - TODAY).days)


def test_says_now_while_a_period_is_running():
    assert _days_until_harvest([(date(2026, 10, 1), date(2026, 11, 15))], TODAY) == "Now"


def test_the_last_day_of_a_period_still_counts_as_now():
    assert _days_until_harvest([(date(2026, 9, 1), TODAY)], TODAY) == "Now"


def test_a_dash_when_no_farm_has_an_estimate():
    assert _days_until_harvest([], TODAY) == "\u2014"
