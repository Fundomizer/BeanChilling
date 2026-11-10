"""QA 2026-11-09 B2: which owner-drawn outlines are refused."""
from app.services.boundary_service import ring_problem


def test_a_plain_square_is_fine():
    assert ring_problem([[0, 0], [1, 0], [1, 1], [0, 1]]) is None


def test_a_closed_ring_is_fine():
    assert ring_problem([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]) is None


def test_a_bow_tie_is_refused():
    assert "cross" in ring_problem([[0, 0], [1, 1], [1, 0], [0, 1]])


def test_corners_in_a_line_have_no_area():
    assert "no area" in ring_problem([[0, 0], [1, 1], [2, 2]])


def test_a_side_touching_another_corner_is_refused():
    # the fifth corner sits on the first side
    assert "cross" in ring_problem([[0, 0], [2, 0], [2, 2], [0, 2], [1, 0]])


def test_too_few_corners():
    assert "3 different corners" in ring_problem([[0, 0], [1, 1], [0, 0]])
