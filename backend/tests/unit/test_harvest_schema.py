"""QA 2026-11-09 B5: 0.0001 kg passed "more than 0" and was stored as 0.00 kg."""
import pytest
from marshmallow import ValidationError

from app.schemas.harvest_schema import HarvestRecordWriteSchema


def _load(quantity):
    return HarvestRecordWriteSchema().load({"farm_id": 1, "harvest_date": "2026-11-10", "quantity": quantity})


@pytest.mark.parametrize("quantity", [0.01, 1.5, 100000])
def test_amounts_the_column_keeps_are_accepted(quantity):
    assert _load(quantity)["quantity"] == quantity


@pytest.mark.parametrize("quantity", [0, 0.0001, 0.009, -1, 100000.01])
def test_amounts_outside_0_01_to_100000_are_refused(quantity):
    with pytest.raises(ValidationError):
        _load(quantity)
