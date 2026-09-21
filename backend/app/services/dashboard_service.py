from datetime import date

from app.models import User, UserType
from app.services.farm_service import list_farms_for_user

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


def build_dashboard(user: User) -> dict:
    """Shape of DashboardDto (frontend/src/types/DashboardTypes.ts).

    Only farm owners have farm data to summarize -- farm_user (shared/roaster
    access) isn't wired into listing yet -- so other roles get a greeting and
    no tiles, which the screen renders as "Nothing to show yet".
    """
    dashboard = {
        "role": user.type,
        "user_name": f"{user.first_name} {user.last_name}".strip(),
        "context_line": "",
        "stats": [],
        "quick_actions": [],
    }
    if user.type != UserType.FARM_OWNER:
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
        _measure("arabica", "Arabica", "arabica", arabica, _share(arabica, len(trees))),
        _measure("robusta", "Robusta", "robusta", robusta, _share(robusta, len(trees))),
    ]
    dashboard["quick_actions"] = _QUICK_ACTIONS
    return dashboard
