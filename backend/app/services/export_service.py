"""The owner's "Export to Excel": one farm's profile, trees and harvests as an
.xlsx workbook (the adviser asked for the data to be usable in Excel)."""
from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Font

from app.models import Farm
from app.services.harvest_service import KG_PER_UNIT

_TREE_COLUMNS = (
    ("Tree ID", lambda t: t.display_id),
    ("Name", lambda t: t.name),
    ("Variety", lambda t: t.type),
    ("Latitude", lambda t: _lat_lng(t.coordinate)[0]),
    ("Longitude", lambda t: _lat_lng(t.coordinate)[1]),
    ("Address", lambda t: t.address),
    ("Date planted", lambda t: t.date_planted),
    ("Date documented", lambda t: t.date_documented),
    ("Height (cm)", lambda t: t.height_cm),
    ("Canopy width (cm)", lambda t: t.canopy_cm),
    ("Vigor", lambda t: t.vigor),
    ("Age at first flowering (months)", lambda t: t.first_flowering_months),
    ("Age at first fruiting (months)", lambda t: t.first_fruiting_months),
    ("Yield per tree (kg)", lambda t: _number(t.yield_per_tree_kg)),
    ("Leaf attributes", lambda t: ", ".join(a.replace("_", " ") for a in t.leaf_attributes or [])),
    ("Notes", lambda t: t.notes),
)

_HARVEST_COLUMNS = (
    ("Harvest date", lambda h: h.harvest_date),
    ("Time picked", lambda h: h.harvest_time.strftime("%H:%M") if h.harvest_time else None),
    ("Quantity", lambda h: _number(h.raw_yield)),
    ("Unit", lambda h: h.unit),
    ("Quantity (kg)", lambda h: round(float(h.raw_yield or 0) * KG_PER_UNIT.get(h.unit, 1.0), 2)),
    ("Quality grade", lambda h: h.quality_grade),
    ("Harvest method", lambda h: h.harvest_method),
    ("Notes", lambda h: h.notes),
)


def _lat_lng(coordinate: str | None) -> tuple[float | None, float | None]:
    if not coordinate:
        return None, None
    lat, lng = coordinate.split(",")
    return float(lat), float(lng)


def _number(value) -> float | None:
    return float(value) if value is not None else None


def _sheet(workbook: Workbook, title: str, columns, rows, first: bool = False):
    sheet = workbook.active if first else workbook.create_sheet()
    sheet.title = title
    sheet.append([header for header, _ in columns])
    for cell in sheet[1]:
        cell.font = Font(bold=True)
    for row in rows:
        sheet.append([read(row) for _, read in columns])
    for index, (header, _) in enumerate(columns, start=1):
        sheet.column_dimensions[sheet.cell(row=1, column=index).column_letter].width = max(12, len(header) + 2)
    sheet.freeze_panes = "A2"
    return sheet


def farm_workbook(farm: Farm) -> bytes:
    workbook = Workbook()
    lat, lng = _lat_lng(farm.coordinate)
    profile = (
        ("Farm", farm.name),
        ("Code", farm.code),
        ("Address", farm.address),
        ("Latitude", lat),
        ("Longitude", lng),
        ("Size (ha)", _number(farm.size)),
        ("Varieties", ", ".join(farm.varieties or [])),
        ("Processing", ", ".join(farm.processing_methods or [])),
        ("Trees", len(farm.trees)),
    )
    _sheet(workbook, "Farm", (("Field", lambda r: r[0]), ("Value", lambda r: r[1])), profile, first=True)
    trees = sorted(farm.trees, key=lambda t: (t.type == "robusta", t.tree_number or 0, t.tree_id))
    _sheet(workbook, "Trees", _TREE_COLUMNS, trees)
    harvests = sorted(farm.harvests, key=lambda h: (h.harvest_date is None, h.harvest_date, h.harvest_rec_id))
    _sheet(workbook, "Harvests", _HARVEST_COLUMNS, harvests)

    buffer = BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def owner_workbook(farms: list[Farm]) -> bytes:
    """Settings › Export to Excel: every farm of the owner in one workbook,
    one row per farm, then every tree and harvest with its farm's name."""
    workbook = Workbook()
    _sheet(workbook, "Farms", (
        ("Farm", lambda f: f.name),
        ("Code", lambda f: f.code),
        ("Address", lambda f: f.address),
        ("Latitude", lambda f: _lat_lng(f.coordinate)[0]),
        ("Longitude", lambda f: _lat_lng(f.coordinate)[1]),
        ("Trees", lambda f: len(f.trees)),
        ("Harvests", lambda f: len(f.harvests)),
    ), farms, first=True)
    with_farm = lambda columns: (("Farm", lambda pair: pair[0].name),) + tuple(
        (header, (lambda read: lambda pair: read(pair[1]))(read)) for header, read in columns
    )
    trees = [(f, t) for f in farms for t in sorted(f.trees, key=lambda t: (t.type == "robusta", t.tree_number or 0, t.tree_id))]
    _sheet(workbook, "Trees", with_farm(_TREE_COLUMNS), trees)
    harvests = [(f, h) for f in farms for h in sorted(f.harvests, key=lambda h: (h.harvest_date is None, h.harvest_date, h.harvest_rec_id))]
    _sheet(workbook, "Harvests", with_farm(_HARVEST_COLUMNS), harvests)
    buffer = BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def export_file_name(farm: Farm) -> str:
    return f"{farm.code or f'farm-{farm.farm_id}'}-beanchilling.xlsx"
