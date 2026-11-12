"""Estimated next harvest for a farm, worked out only from the harvest records
its owner logged (date + quantity). No model, no weather, no tree-age curve:
the adviser asked roasters to see "an estimated harvest based on yield data",
and the records are the only yield data the app collects.

How it works:
1. Records are grouped into seasons: a record less than SEASON_GAP_DAYS after
   the previous one belongs to the same season.
2. A season is closed once its last record is SEASON_GAP_DAYS old. With at
   least MIN_SEASONS closed seasons, the still-running season is left out,
   since its total is not final yet. With fewer, every season recorded counts
   (the running one too), so "2 of 2 harvest seasons added" always comes with
   an estimate: users read the old closed-only count ("still 0/2 after I
   logged a harvest") as a bug.
3. The estimate is the range between the lowest and highest season total of
   the last MAX_SEASONS seasons used, rounded outwards to ROUND_TO_KG.
4. The expected period repeats the last closed season's months a year later
   (or more years, if seasons were skipped, so it is never in the past).
At least MIN_SEASONS seasons are needed; otherwise there is no estimate.
"""
from datetime import date

from app.extensions import db
from app.models import Farm, HarvestRecord
from app.services.harvest_service import KG_PER_UNIT

SEASON_GAP_DAYS = 90
MIN_SEASONS = 2
MAX_SEASONS = 3
ROUND_TO_KG = 10
# Kilograms of fresh cherry for one kilogram of green coffee once processed.
# Real farms range about 5-6.25 : 1 depending on variety and processing; this
# is a middle value, so the green figures are labelled approximate.
CHERRY_TO_GREEN_RATIO = 5.5


def _kg(record: HarvestRecord) -> float:
    return float(record.raw_yield or 0) * KG_PER_UNIT.get(record.unit or "kg", 1.0)


def _seasons(records: list[HarvestRecord]) -> list[dict]:
    seasons: list[dict] = []
    for record in sorted(records, key=lambda r: r.harvest_date):
        if seasons and (record.harvest_date - seasons[-1]["end"]).days < SEASON_GAP_DAYS:
            seasons[-1]["end"] = record.harvest_date
            seasons[-1]["total_kg"] += _kg(record)
            seasons[-1]["records"] += 1
            seasons[-1]["lines"].append(record)
        else:
            seasons.append({
                "start": record.harvest_date,
                "end": record.harvest_date,
                "total_kg": _kg(record),
                "records": 1,
                "lines": [record],
            })
    return seasons


def _one_year_later(day: date) -> date:
    try:
        return day.replace(year=day.year + 1)
    except ValueError:  # Feb 29
        return day.replace(year=day.year + 1, day=28)


def _round_down(kg: float) -> int:
    return int(kg // ROUND_TO_KG * ROUND_TO_KG)


def _round_up(kg: float) -> int:
    return int(-(-kg // ROUND_TO_KG) * ROUND_TO_KG)


def _iso(season: dict) -> dict:
    return {
        "start": season["start"].isoformat(),
        "end": season["end"].isoformat(),
        "total_kg": round(season["total_kg"], 2),
        "records": season["records"],
    }


def _with_records(season: dict) -> dict:
    """A season as the "How this is estimated" screen lists it: its dates,
    total and each record behind the total."""
    return {
        "start": season["start"].isoformat(),
        "end": season["end"].isoformat(),
        "total_kg": round(season["total_kg"], 2),
        "records": [
            {"date": r.harvest_date.isoformat(), "kg": round(_kg(r), 2)} for r in season["lines"]
        ],
    }


def _all_seasons(records: list[HarvestRecord]) -> list[dict]:
    return _seasons([r for r in records if r.harvest_date is not None and r.raw_yield is not None])


def _closed_seasons(records: list[HarvestRecord], today: date) -> list[dict]:
    return [s for s in _all_seasons(records) if (today - s["end"]).days >= SEASON_GAP_DAYS]


def _seasons_for_estimate(records: list[HarvestRecord], today: date) -> list[dict]:
    """The seasons the estimate is worked out from (see step 2 above)."""
    closed = _closed_seasons(records, today)
    if len(closed) >= MIN_SEASONS:
        return closed[-MAX_SEASONS:]
    return _all_seasons(records)[-MAX_SEASONS:]


def estimate_next_harvest(records: list[HarvestRecord], today: date | None = None) -> dict:
    today = today or date.today()
    used = _seasons_for_estimate(records, today)

    if len(used) < MIN_SEASONS:
        added = len(_all_seasons(records))
        return {
            "status": "not_enough_data",
            # Every season recorded, the running one included: what the
            # owner has added toward the estimate ("1 of 2 seasons added").
            # closed_seasons keeps its name for older app versions.
            "seasons_added": added,
            "closed_seasons": added,
            "seasons_needed": MIN_SEASONS,
            "seasons_used": [_iso(s) for s in used],
        }

    totals = [s["total_kg"] for s in used]
    last = used[-1]
    # Normally one year after the last season; if a season was skipped (no
    # records), keep moving a year on so the period is never in the past.
    expected_start, expected_end = _one_year_later(last["start"]), _one_year_later(last["end"])
    while expected_end < today:
        expected_start, expected_end = _one_year_later(expected_start), _one_year_later(expected_end)
    return {
        "status": "estimated",
        "unit": "kg",
        "low_kg": _round_down(min(totals)),
        "high_kg": _round_up(max(totals)),
        "expected_start": expected_start.isoformat(),
        "expected_end": expected_end.isoformat(),
        "last_season_kg": round(last["total_kg"], 2),
        # The same range as green coffee, after processing (approx.): the
        # form roasters work with
        "green_low_kg": _round_down(min(totals) / CHERRY_TO_GREEN_RATIO),
        "green_high_kg": _round_up(max(totals) / CHERRY_TO_GREEN_RATIO),
        "cherry_to_green_ratio": CHERRY_TO_GREEN_RATIO,
        "seasons_used": [_iso(s) for s in used],
    }


class _VarietyRecord:
    """A harvest record narrowed to one variety's kg, for the estimate."""
    def __init__(self, record: HarvestRecord, kg: float):
        self.harvest_date = record.harvest_date
        self.harvest_rec_id = record.harvest_rec_id
        self.raw_yield = kg
        self.unit = "kg"


def variety_kg(record: HarvestRecord, variety: str, arabica_share: float) -> float:
    """This record's kg of one variety: as logged (Nov 12 on), or for older
    records the total split by the farm's share of that variety's trees."""
    if record.arabica_kg is not None or record.robusta_kg is not None:
        value = record.arabica_kg if variety == "arabica" else record.robusta_kg
        return float(value or 0)
    share = arabica_share if variety == "arabica" else 1 - arabica_share
    return _kg(record) * share


def variety_summaries(records: list[HarvestRecord], arabica_trees: int, robusta_trees: int, today: date) -> dict:
    """The estimate and latest harvest of each variety the farm grows (Figma
    redesign, Nov 12: expected harvest per variety, and the roasters' variety
    filter shows that variety's own kg)."""
    trees = arabica_trees + robusta_trees
    arabica_share = arabica_trees / trees if trees else 0.5
    result = {}
    for variety, count in (("arabica", arabica_trees), ("robusta", robusta_trees)):
        own = [
            _VarietyRecord(r, kg)
            for r in records
            if r.harvest_date is not None and r.raw_yield is not None
            and (kg := variety_kg(r, variety, arabica_share)) > 0
        ]
        if not own and count == 0:
            continue
        latest = max(own, key=lambda r: (r.harvest_date, r.harvest_rec_id or 0), default=None)
        result[variety] = {
            "trees": count,
            "latest_harvest": {"harvest_date": latest.harvest_date.isoformat(), "quantity_kg": round(latest.raw_yield, 2)} if latest else None,
            "estimate": estimate_next_harvest(own, today),
        }
    return result


def harvest_summary(farm_id: int, today: date | None = None) -> dict:
    """What anyone browsing a farm sees about its harvests (thesis Table 8:
    roasters see coffee volume and harvest date): the latest recorded harvest
    and the estimate, plus the seasons the estimate used with the records
    behind each total (only date and kg, as on the estimate itself)."""
    today = today or date.today()
    records = HarvestRecord.query.filter_by(farm_id=farm_id).all()
    farm = db.session.get(Farm, farm_id)
    latest = max(
        (r for r in records if r.harvest_date is not None),
        key=lambda r: (r.harvest_date, r.harvest_rec_id),
        default=None,
    )
    return {
        "farm_id": farm_id,
        "latest_harvest": {
            "harvest_date": latest.harvest_date.isoformat(),
            "quantity_kg": round(_kg(latest), 2),
        } if latest else None,
        "estimate": estimate_next_harvest(records, today),
        "seasons": [_with_records(s) for s in _seasons_for_estimate(records, today)],
        "by_variety": variety_summaries(
            records,
            farm.arabica_count if farm else 0,
            farm.robusta_count if farm else 0,
            today,
        ),
    }
