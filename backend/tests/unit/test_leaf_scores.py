"""interpret() turns the model's raw outputs into what the app shows (adviser
feedback #1: not-a-coffee-leaf class, calibrated confidence, top scores)."""
import pytest

from app.services.coffee_variety_service import interpret


def test_two_class_model_gives_both_scores_highest_first():
    result = interpret([2.0, 0.0], ["arabica", "robusta"])
    assert result["variety"] == "arabica"
    assert result["not_coffee_leaf"] is False
    assert [s["label"] for s in result["scores"]] == ["arabica", "robusta"]
    assert sum(s["score"] for s in result["scores"]) == pytest.approx(1.0)
    assert result["confidence"] == pytest.approx(result["scores"][0]["score"])


def test_temperature_above_one_softens_an_overconfident_answer():
    sharp = interpret([4.0, 0.0], ["arabica", "robusta"])["confidence"]
    calibrated = interpret([4.0, 0.0], ["arabica", "robusta"], temperature=2.0)["confidence"]
    assert calibrated < sharp


def test_a_not_coffee_class_flags_the_photo_but_still_names_a_variety():
    result = interpret([0.1, 0.4, 3.0], ["arabica", "robusta", "not_coffee_leaf"])
    assert result["not_coffee_leaf"] is True
    assert result["variety"] == "robusta"
    assert result["scores"][0]["label"] == "not_coffee_leaf"


def test_a_bad_temperature_is_ignored():
    assert interpret([1.0, 0.0], ["arabica", "robusta"], temperature=0)["confidence"] == pytest.approx(
        interpret([1.0, 0.0], ["arabica", "robusta"])["confidence"]
    )
