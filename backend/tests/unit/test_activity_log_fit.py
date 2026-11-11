"""QA 2026-11-10 round 2: log lines are cut to the 255-character column."""
from app.services.activity_log_service import _fit


def test_short_text_is_kept():
    assert _fit("Farm added - Kapetilyo") == "Farm added - Kapetilyo"


def test_long_text_is_cut_to_255_with_an_ellipsis():
    cut = _fit("Farm added - " + "N" * 300)
    assert len(cut) == 255
    assert cut.endswith("…")
