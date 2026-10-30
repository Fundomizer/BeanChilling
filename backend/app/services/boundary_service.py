"""A farm's boundary on the map.

Until the owner draws their own, the boundary is worked out from the trees: a
circle of BUFFER_METRES around every tree pin, wrapped in one outline (convex
hull). It follows the trees as they are added or removed. Once the owner edits
it, their polygon is kept as it is. "Reset" goes back to the automatic outline.

Polygons are lists of [lng, lat] points, first point repeated at the end
(GeoJSON order, the same as the rest of the API).
"""
import math

from app.extensions import db
from app.models import Farm

BUFFER_METRES = 15
_METRES_PER_DEGREE_LAT = 111_320
_POINTS_PER_TREE = 8


def _tree_points(farm: Farm) -> list[tuple[float, float]]:
    points = []
    for tree in farm.trees:
        if tree.coordinate:
            lat, lng = (float(v) for v in tree.coordinate.split(","))
            points.append((lng, lat))
    return points


def _circle(lng: float, lat: float) -> list[tuple[float, float]]:
    d_lat = BUFFER_METRES / _METRES_PER_DEGREE_LAT
    d_lng = BUFFER_METRES / (_METRES_PER_DEGREE_LAT * max(math.cos(math.radians(lat)), 0.01))
    return [
        (
            lng + d_lng * math.cos(2 * math.pi * i / _POINTS_PER_TREE),
            lat + d_lat * math.sin(2 * math.pi * i / _POINTS_PER_TREE),
        )
        for i in range(_POINTS_PER_TREE)
    ]


def _convex_hull(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """Andrew's monotone chain; counter-clockwise, no repeated end point."""
    points = sorted(set(points))
    if len(points) <= 2:
        return points

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in points:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(points):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def auto_boundary(farm: Farm) -> list[list[float]] | None:
    """The outline around the farm's trees, or None while it has no trees."""
    pins = _tree_points(farm)
    if not pins:
        return None
    hull = _convex_hull([point for pin in pins for point in _circle(*pin)])
    return _closed([list(p) for p in hull])


def _closed(ring: list[list[float]]) -> list[list[float]]:
    return ring if ring[0] == ring[-1] else ring + [ring[0]]


def farm_boundary(farm: Farm) -> dict:
    if farm.boundary:
        return {"polygon": farm.boundary, "edited": True}
    return {"polygon": auto_boundary(farm), "edited": False}


def set_boundary(farm: Farm, ring: list[list[float]]) -> dict:
    farm.boundary = _closed([[float(lng), float(lat)] for lng, lat in ring])
    db.session.commit()
    return farm_boundary(farm)


def reset_boundary(farm: Farm) -> dict:
    farm.boundary = None
    db.session.commit()
    return farm_boundary(farm)
