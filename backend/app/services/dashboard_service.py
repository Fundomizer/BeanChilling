from datetime import date

from app.models import User, UserType
from app.services.farm_service import list_farms_for_user
from app.services.harvest_service import total_yield_kg

# The Cordillera harvest season (thesis Figure 8's "remaining days until
# harvest") -- the paper names the stat but gives no formula anywhere, and no
# per-tree ripening/maturity model exists. This is a fixed placeholder window,
# not a real prediction: it matches the paper's own SAMCIS record, where both
# actual harvests happened in January (2025, then 2026), and covers neither
# Arabica nor Robusta specifically since no reliable per-variety window for
# this plantation's elevation is available. Revisit once real season data
# (or a ripening model) exists; disclose as an assumption, not a fact.
_HARVEST_WINDOW_START_MONTH_DAY = (11, 1)  # Nov 1
_HARVEST_WINDOW_END_MONTH_DAY = (2, 28)  # Feb 28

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


def _days_until_harvest(today: date) -> str:
    """"0" during the window itself (shown as "Now"), else the day count until
    the window's next Nov 1 start. See the module comment on the window
    constants for what this is standing in for and why."""
    year = today.year
    windows = (
        (date(year - 1, *_HARVEST_WINDOW_START_MONTH_DAY), date(year, *_HARVEST_WINDOW_END_MONTH_DAY)),
        (date(year, *_HARVEST_WINDOW_START_MONTH_DAY), date(year + 1, *_HARVEST_WINDOW_END_MONTH_DAY)),
    )
    for start, end in windows:
        if start <= today <= end:
            return "Now"
    upcoming_start = windows[1][0] if today < windows[1][0] else date(year + 1, *_HARVEST_WINDOW_START_MONTH_DAY)
    return str((upcoming_start - today).days)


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
            "body": {"kind": "measure", "value": _days_until_harvest(today)},
        },
        _measure("arabica", "Arabica", "arabica", arabica, _share(arabica, len(trees))),
        _measure("robusta", "Robusta", "robusta", robusta, _share(robusta, len(trees))),
    ]
    if user.type == UserType.FARM_OWNER:
        dashboard["quick_actions"] = _QUICK_ACTIONS
    return dashboard
