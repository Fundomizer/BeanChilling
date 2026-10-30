from datetime import date

from app.models import HarvestRecord, User, UserType
from app.services.farm_service import list_farms_for_user
from app.services.harvest_estimate_service import estimate_next_harvest
from app.services.harvest_service import total_yield_kg

_QUICK_ACTIONS = [
    {"id": "log-harvest", "label": "Log Harvest", "icon_key": "logHarvest"},
    {"id": "scan-leaf", "label": "Scan Leaf", "icon_key": "scanLeaf"},
]


def _measure(stat_id: str, label: str, icon_key: str, value: int, trend: dict | None = None) -> dict:
    body = {"kind": "measure", "value": f"{value:,}"}
    if trend:
        body["trend"] = trend
    return {"id": stat_id, "label": label, "icon_key": icon_key, "body": body}


def _share(count: int, total: int) -> dict:
    return {"value": f"{round(100 * count / total) if total else 0}%", "direction": "neutral"}


def _days_until_harvest(periods: list[tuple[date, date]], today: date) -> str:
    """The "Days Until Harvest" tile (thesis Figure 8), from the harvest
    estimate (harvest_estimate_service): the nearest expected harvest period
    across the user's farms. "Now" while a period is running, a day count until
    the nearest one starts, or a dash when no farm has an estimate yet (it
    needs harvests from at least 2 seasons)."""
    if any(start <= today <= end for start, end in periods):
        return "Now"
    upcoming = [start for start, _ in periods if start > today]
    return str((min(upcoming) - today).days) if upcoming else "\u2014"


def _expected_periods(farm_ids: list[int], today: date) -> list[tuple[date, date]]:
    """Each farm's estimated next harvest period, for farms that have an estimate."""
    periods = []
    for farm_id in farm_ids:
        estimate = estimate_next_harvest(HarvestRecord.query.filter_by(farm_id=farm_id).all(), today)
        if estimate["status"] == "estimated":
            periods.append((date.fromisoformat(estimate["expected_start"]), date.fromisoformat(estimate["expected_end"])))
    return periods


def build_dashboard(user: User) -> dict:
    """Shape of DashboardDto (frontend/src/types/DashboardTypes.ts).

    Farm owners and coffee roasters get tiles over the farms they can see (a
    roaster's are the ones owners granted them). Roasters get no quick actions:
    logging a harvest and scanning leaves for a new tree are owner tasks. Other
    roles get a greeting and no tiles, which the screen renders as "Nothing to
    show yet".
    """
    dashboard = {
        "role": user.type,
        "user_name": f"{user.first_name} {user.last_name}".strip(),
        "context_line": "",
        "stats": [],
        "quick_actions": [],
    }
    if user.type not in (UserType.FARM_OWNER, UserType.COFFEE_ROASTER):
        return dashboard

    farms = list_farms_for_user(user.user_id)
    trees = [tree for farm in farms for tree in farm.trees]
    arabica = sum(1 for tree in trees if tree.type == "arabica")
    robusta = sum(1 for tree in trees if tree.type == "robusta")

    today = date.today()
    planted_this_month = sum(
        1
        for tree in trees
        if tree.date_planted and (tree.date_planted.year, tree.date_planted.month) == (today.year, today.month)
    )

    dashboard["context_line"] = (
        f"{len(farms)} farm{'s' if len(farms) != 1 else ''}" if farms else "No farms yet"
    )
    dashboard["stats"] = [
        _measure(
            "total-plants",
            "Total Plants",
            "totalPlants",
            len(trees),
            {
                "value": str(planted_this_month),
                "direction": "up" if planted_this_month else "neutral",
                "caption": "planted this month",
            },
        ),
        _measure("farms", "Farms", "farms", len(farms)),
        {
            "id": "total-yield",
            "label": "Total Yield",
            "icon_key": "totalYield",
            "body": {"kind": "measure", "value": f"{round(total_yield_kg(user.user_id)):,} kg"},
        },
        {
            "id": "days-until-harvest",
            "label": "Days Until Harvest",
            "icon_key": "daysTillHarvest",
            "body": {"kind": "measure", "value": _days_until_harvest(_expected_periods([f.farm_id for f in farms], today), today)},
        },
        _measure("arabica", "Arabica", "arabica", arabica, _share(arabica, len(trees))),
        _measure("robusta", "Robusta", "robusta", robusta, _share(robusta, len(trees))),
    ]
    if user.type == UserType.FARM_OWNER:
        dashboard["quick_actions"] = _QUICK_ACTIONS
    return dashboard
