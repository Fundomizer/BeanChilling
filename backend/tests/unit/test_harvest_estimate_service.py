"""The estimated next harvest is worked out from logged records only. The
cases below use the sample farms shown in the Figma screens."""
from datetime import date

from app.models import HarvestRecord
from app.services.harvest_estimate_service import estimate_next_harvest

TODAY = date(2026, 10, 29)


def _record(day: str, kg: float, unit: str = "kg") -> HarvestRecord:
    return HarvestRecord(harvest_date=date.fromisoformat(day), raw_yield=kg, unit=unit)


def test_two_closed_seasons_give_a_range_and_a_period_one_year_later():
    # SCP-01: May 2025 season 420 kg; Apr-May 2026 season 180 + 320 = 500 kg
    records = [_record("2025-05-06", 420), _record("2026-04-20", 180), _record("2026-05-18", 320)]

    estimate = estimate_next_harvest(records, TODAY)

    assert estimate["status"] == "estimated"
    assert (estimate["low_kg"], estimate["high_kg"]) == (420, 500)
    assert (estimate["expected_start"], estimate["expected_end"]) == ("2027-04-20", "2027-05-18")
    assert estimate["last_season_kg"] == 500
    assert [s["total_kg"] for s in estimate["seasons_used"]] == [420, 500]


def test_one_season_is_not_enough():
    # SLP-01: a single record on May 2, 2026
    estimate = estimate_next_harvest([_record("2026-05-02", 210)], TODAY)

    assert estimate["status"] == "not_enough_data"
    assert estimate["closed_seasons"] == 1
    assert estimate["seasons_needed"] == 2


def test_a_season_still_running_is_left_out():
    records = [_record("2024-05-01", 300), _record("2025-05-01", 400), _record("2026-10-01", 50)]

    estimate = estimate_next_harvest(records, TODAY)

    assert [s["start"] for s in estimate["seasons_used"]] == ["2024-05-01", "2025-05-01"]
    assert (estimate["low_kg"], estimate["high_kg"]) == (300, 400)


def test_only_the_last_three_closed_seasons_count_and_range_rounds_outwards():
    records = [_record(f"{year}-05-01", kg) for year, kg in [(2021, 900), (2022, 301), (2023, 455), (2024, 399)]]

    estimate = estimate_next_harvest(records, TODAY)

    assert len(estimate["seasons_used"]) == 3
    assert (estimate["low_kg"], estimate["high_kg"]) == (300, 460)


def test_other_units_are_converted_to_kg():
    records = [_record("2024-05-01", 5, "sacks"), _record("2025-05-01", 300)]

    estimate = estimate_next_harvest(records, TODAY)

    assert (estimate["low_kg"], estimate["high_kg"]) == (300, 300)


def test_no_records_means_not_enough_data():
    assert estimate_next_harvest([], TODAY)["status"] == "not_enough_data"


def test_the_expected_period_is_never_in_the_past_when_a_season_was_skipped():
    # No harvest logged in 2026: the 2025 season's months move to 2027, not 2026.
    records = [_record("2024-05-01", 300), _record("2025-05-01", 400)]

    estimate = estimate_next_harvest(records, TODAY)

    assert (estimate["expected_start"], estimate["expected_end"]) == ("2027-05-01", "2027-05-01")


def test_a_harvest_just_logged_counts_as_a_season_added():
    # User feedback (Nov 11): "still 0/2 even if there is already a harvest".
    # A season still running counts toward the tally.
    estimate = estimate_next_harvest([_record("2026-10-20", 120)], TODAY)

    assert estimate["status"] == "not_enough_data"
    assert estimate["seasons_added"] == 1


def test_two_harvests_in_one_season_are_one_season_added():
    estimate = estimate_next_harvest([_record("2026-09-01", 100), _record("2026-10-20", 120)], TODAY)

    assert estimate["seasons_added"] == 1


def test_one_finished_season_and_one_running_give_an_estimate():
    # "2 of 2 added" always comes with an estimate
    records = [_record("2025-05-06", 420), _record("2026-10-20", 180)]

    estimate = estimate_next_harvest(records, TODAY)

    assert estimate["status"] == "estimated"
    assert (estimate["low_kg"], estimate["high_kg"]) == (180, 420)
