"""A farm's boundary on the map.

Until the owner draws their own, the boundary is worked out from the trees: a
circle of BUFFER_METRES around every tree pin, wrapped in one outline (convex
hull). It follows the trees as they are added or removed. Once the owner edits
it, their polygon is kept as it is. "Reset" goes back to the automatic outline.

Polygons are lists of [lng, lat] points, first point repeated at the end
(GeoJSON order, the same as the rest of the API).

Where two farms' outlines overlap, the farm with the nearest tree wins that
ground (Robe's rule, Nov 3): `claimed` is the part of a farm's outline that
is closer to one of its own trees than to any tree of a neighbouring farm.
It is one or more pieces (one per tree whose cell reaches the outline), so
the app fills `claimed` and draws the outline as the edge.
"""
import math

from sqlalchemy import Numeric, cast, func, select

from app.extensions import db
from app.models import Farm
from app.models.coffee_tree import CoffeeTree

BUFFER_METRES = 15
_METRES_PER_DEGREE_LAT = 111_320
_POINTS_PER_TREE = 8


def _point(coordinate: str) -> tuple[float, float]:
    """A stored "lat,lng" as (lng, lat)."""
    lat, lng = (float(v) for v in coordinate.split(","))
    return lng, lat


def _tree_points(farm: Farm) -> list[tuple[float, float]]:
    return [_point(tree.coordinate) for tree in farm.trees if tree.coordinate]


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


def _outline_around(pins: list[tuple[float, float]]) -> list[list[float]] | None:
    if not pins:
        return None
    hull = _convex_hull([point for pin in pins for point in _circle(*pin)])
    return _closed([list(p) for p in hull])


def auto_boundary(farm: Farm) -> list[list[float]] | None:
    """The outline around the farm's trees, or None while it has no trees."""
    return _outline_around(_tree_points(farm))


def _closed(ring: list[list[float]]) -> list[list[float]]:
    return ring if ring[0] == ring[-1] else ring + [ring[0]]


def _bbox(ring):
    lngs = [p[0] for p in ring]
    lats = [p[1] for p in ring]
    return min(lngs), min(lats), max(lngs), max(lats)


def _bboxes_touch(a, b) -> bool:
    return not (a[2] < b[0] or b[2] < a[0] or a[3] < b[1] or b[3] < a[1])


def _clip_closer(ring, own, other, lat_scale):
    """The part of `ring` closer to `own` than to `other` (Sutherland-Hodgman
    against the perpendicular bisector). Points as (lng, lat); distances in
    local metres, so the bisector is where it would be on the ground."""
    def side(p):
        dx1, dy1 = (p[0] - own[0]) * lat_scale, p[1] - own[1]
        dx2, dy2 = (p[0] - other[0]) * lat_scale, p[1] - other[1]
        return (dx2 * dx2 + dy2 * dy2) - (dx1 * dx1 + dy1 * dy1)  # > 0: closer to own

    out = []
    for i, cur in enumerate(ring):
        prev = ring[i - 1]
        s_cur, s_prev = side(cur), side(prev)
        if s_cur >= 0:
            if s_prev < 0:
                t = s_prev / (s_prev - s_cur)
                out.append((prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])))
            out.append(cur)
        elif s_prev >= 0:
            t = s_prev / (s_prev - s_cur)
            out.append((prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])))
    return out


def _rival_trees(farm_id: int, box) -> list[tuple[float, float]]:
    """The tree pins of every other farm whose outline's bounding box touches
    `box`, in farm order and tree order.

    Three queries however many farms there are, and only nearby farms' trees
    are read:
    1. each other farm's tree extent (min/max lat and lng), worked out by the
       database from the stored "lat,lng" text, one small row per farm;
    2. the farms' drawn outlines;
    3. the trees of the farms that can be neighbours.
    The extent check is a little generous (a full buffer around the outermost
    trees, plus rounding room), so it never skips a farm the exact test at the
    end would keep: results are the same as building every farm's outline."""
    comma = func.instr(CoffeeTree.coordinate, ",")
    lat = cast(func.substr(CoffeeTree.coordinate, 1, comma - 1), Numeric(12, 7))
    lng = cast(func.substr(CoffeeTree.coordinate, comma + 1), Numeric(12, 7))
    has_pin = (CoffeeTree.farm_id != farm_id, CoffeeTree.coordinate.is_not(None), CoffeeTree.coordinate != "")

    d_lat = BUFFER_METRES / _METRES_PER_DEGREE_LAT
    slack = 1e-5  # rounding room for the database's decimal conversion
    near: set[int] = set()
    for other_id, min_lat, max_lat, min_lng, max_lng in db.session.execute(
        select(CoffeeTree.farm_id, func.min(lat), func.max(lat), func.min(lng), func.max(lng))
        .where(*has_pin)
        .group_by(CoffeeTree.farm_id)
    ):
        min_lat, max_lat, min_lng, max_lng = (float(v) for v in (min_lat, max_lat, min_lng, max_lng))
        widest = max(abs(min_lat), abs(max_lat)) + d_lat
        d_lng = BUFFER_METRES / (_METRES_PER_DEGREE_LAT * max(math.cos(math.radians(widest)), 0.01))
        rough = (min_lng - d_lng - slack, min_lat - d_lat - slack, max_lng + d_lng + slack, max_lat + d_lat + slack)
        if _bboxes_touch(box, rough):
            near.add(other_id)

    # A farm with a drawn outline is judged by that outline only, never by its trees
    has_drawn, drawn_touching = set(), set()
    for other_id, drawn in db.session.execute(select(Farm.farm_id, Farm.boundary).where(Farm.farm_id != farm_id)):
        if drawn:
            has_drawn.add(other_id)
            if _bboxes_touch(box, _bbox(drawn)):
                drawn_touching.add(other_id)
    candidates = (near - has_drawn) | drawn_touching
    if not candidates:
        return []

    pins_by_farm: dict[int, list[tuple[float, float]]] = {}
    for other_id, coordinate in db.session.execute(
        select(CoffeeTree.farm_id, CoffeeTree.coordinate)
        .where(*has_pin, CoffeeTree.farm_id.in_(candidates))
        .order_by(CoffeeTree.farm_id, CoffeeTree.tree_id)
    ):
        pins_by_farm.setdefault(other_id, []).append(_point(coordinate))

    rivals = []
    for other_id in sorted(candidates):
        pins = pins_by_farm.get(other_id, [])
        if other_id in drawn_touching:
            rivals.extend(pins)  # its drawn outline touches (checked above)
        elif pins and _bboxes_touch(box, _bbox(_outline_around(pins))):
            rivals.extend(pins)
    return rivals


def claimed_area(farm: Farm, polygon: list[list[float]]) -> list[list[list[float]]]:
    """The pieces of `polygon` where this farm has the nearest tree.

    With no neighbouring farm whose outline overlaps, the whole polygon. With
    neighbours, one piece per own tree: the polygon clipped to the ground
    closer to that tree than to every other tree, neighbouring or its own,
    so the pieces sit side by side without overlapping. Pieces that clip
    away to nothing are dropped. A farm with no trees keeps its drawn outline
    only where no neighbour's tree is nearer than its centre."""
    ring = [tuple(p) for p in polygon[:-1]] if polygon[0] == polygon[-1] else [tuple(p) for p in polygon]
    own_pins = _tree_points(farm)
    box = _bbox(ring)
    rivals = _rival_trees(farm.farm_id, box)
    if not rivals:
        return [_closed([list(p) for p in ring])]
    lat_scale = max(math.cos(math.radians(ring[0][1])), 0.01)
    if not own_pins:
        cx = sum(p[0] for p in ring) / len(ring)
        cy = sum(p[1] for p in ring) / len(ring)
        own_pins = [(cx, cy)]
    pieces = []
    for index, own in enumerate(own_pins):
        cell = ring
        # Clipped against the farm's own other trees too, so each piece is
        # that tree's own share and the pieces don't overlap. Clipped against
        # neighbours only, every piece was nearly the whole outline: 120
        # overlapping copies, drawn on top of each other as dark, glitchy
        # triangles inside the boundary (Robe, Nov 12).
        others = rivals + [p for i, p in enumerate(own_pins) if i != index and p != own]
        for other in others:
            cell = _clip_closer(cell, own, other, lat_scale)
            if len(cell) < 3:
                break
        if len(cell) >= 3:
            pieces.append(_closed([[round(p[0], 7), round(p[1], 7)] for p in cell]))
    return pieces


def farm_boundary(farm: Farm, with_claim: bool = True) -> dict:
    polygon, edited = (farm.boundary, True) if farm.boundary else (auto_boundary(farm), False)
    result = {"polygon": polygon, "edited": edited}
    if with_claim and polygon:
        result["claimed"] = claimed_area(farm, polygon)
    return result


def _cross(o, a, b) -> float:
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])


def _segments_cross(p1, p2, q1, q2) -> bool:
    """True when the two segments meet anywhere other than at a shared end (touching counts)."""
    d1, d2 = _cross(q1, q2, p1), _cross(q1, q2, p2)
    d3, d4 = _cross(p1, p2, q1), _cross(p1, p2, q2)
    if ((d1 > 0) != (d2 > 0)) and ((d3 > 0) != (d4 > 0)) and d1 and d2 and d3 and d4:
        return True

    def on_segment(a, b, c) -> bool:
        return min(a[0], b[0]) <= c[0] <= max(a[0], b[0]) and min(a[1], b[1]) <= c[1] <= max(a[1], b[1])

    return any(
        d == 0 and on_segment(a, b, c)
        for d, a, b, c in ((d1, q1, q2, p1), (d2, q1, q2, p2), (d3, p1, p2, q1), (d4, p1, p2, q2))
    )


def ring_problem(ring: list[list[float]]) -> str | None:
    """Why an owner-drawn outline can't be a farm boundary, or None when it can.

    A boundary whose lines cross (a bow-tie) or that has no area makes "is this
    tree inside the farm?" meaningless, so it is refused (QA 2026-11-09, B2).
    """
    points = [tuple(p) for p in ring]
    if len(points) > 1 and points[0] == points[-1]:
        points = points[:-1]
    if len({p for p in points}) < 3:
        return "Needs at least 3 different corners."
    n = len(points)
    edges = [(points[i], points[(i + 1) % n]) for i in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            if j == i + 1 or (i == 0 and j == n - 1):
                continue  # neighbouring sides share a corner
            if _segments_cross(*edges[i], *edges[j]):
                return "The outline's lines cross. Move a corner so the sides don't cross."
    area2 = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
    if abs(area2) < 1e-12:
        return "The outline has no area. Spread the corners out."
    return None


def set_boundary(farm: Farm, ring: list[list[float]]) -> dict:
    farm.boundary = _closed([[float(lng), float(lat)] for lng, lat in ring])
    db.session.commit()
    return farm_boundary(farm)


def reset_boundary(farm: Farm) -> dict:
    farm.boundary = None
    db.session.commit()
    return farm_boundary(farm)
