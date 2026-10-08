"""Unit tests for the dashboard's harvest-window countdown (thesis Figure 8:
"remaining days until harvest").

The paper names the stat but gives no formula and no per-tree maturity model
exists, so this is a fixed Nov 1 - Feb 28 placeholder window rather than a
real ripening prediction (see the comment in dashboard_service.py). These
tests exercise the pure date logic directly, with a fixed `today`, rather than
depending on the real clock.
"""
from datetime import date

from app.services.dashboard_service import _days_until_harvest


def test_before_the_season_counts_down_to_nov_1():
    assert _days_until_harvest(date(2026, 9, 27)) == "35"


def test_the_day_before_the_season_still_counts_down():
    assert _days_until_harvest(date(2026, 10, 31)) == "1"


def test_the_first_day_of_the_season_reads_now():
    assert _days_until_harvest(date(2026, 11, 1)) == "Now"


def test_mid_season_across_the_year_boundary_reads_now():
    assert _days_until_harvest(date(2026, 12, 25)) == "Now"
    assert _days_until_harvest(date(2027, 1, 15)) == "Now"


def test_the_last_day_of_the_season_still_reads_now():
    assert _days_until_harvest(date(2027, 2, 28)) == "Now"


def test_just_after_the_season_counts_down_to_next_nov_1_not_this_years():
    # Nearly a full year away, not a few days -- this year's window already closed
    assert _days_until_harvest(date(2027, 3, 1)) == str((date(2027, 11, 1) - date(2027, 3, 1)).days)
