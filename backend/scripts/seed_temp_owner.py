"""Add a temporary farm owner with five seasons of realistic harvest data.

For checking the app against data that looks like a real farm: one owner,
one Arabica/Robusta farm in Benguet, a dozen trees and 5 harvest seasons
(Nov 2021 to Feb 2026, 3 to 4 pickings each), so the next-harvest estimate
has enough closed seasons to work with.

Only for a local database. Run from `backend/`:

    TEMP_OWNER_PASSWORD=... .env/bin/python scripts/seed_temp_owner.py

Running it again removes the earlier temp owner first (farm, trees, harvests
and activity log rows go with it, through ON DELETE CASCADE).
"""
import os
import sys
from datetime import date, datetime, time, timedelta
from pathlib import Path
from random import Random

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from werkzeug.security import generate_password_hash  # noqa: E402

from app import create_app  # noqa: E402
from app.extensions import db  # noqa: E402
from app.models import ActivityLog, CoffeeTree, Farm, HarvestRecord, User  # noqa: E402
from app.models.user import UserType  # noqa: E402
from app.services.tree_code_service import new_farm_code  # noqa: E402

EMAIL = "temp.owner@example.test"
FARM_NAME = "Sagada Ridge Coffee Farm"
# Atok, Benguet: Arabica country, about 1,900 m up.
FARM_LAT, FARM_LONG = 16.5812, 120.6714
ADDRESS = "Atok, Benguet, Cordillera Administrative Region"

# (season label, pickings as (harvest_date, kg)). Benguet Arabica is picked
# from about November to February; a farm this size gives 3 to 4 pickings.
# 2023-24 is the lean year (a dry spell), the rest climb slowly as the
# younger trees come into bearing.
SEASONS = [
    ("2021-22", [(date(2021, 11, 20), 38.5), (date(2021, 12, 18), 62.0), (date(2022, 1, 22), 55.0), (date(2022, 2, 12), 24.5)]),
    ("2022-23", [(date(2022, 11, 26), 45.0), (date(2022, 12, 23), 71.5), (date(2023, 1, 28), 60.0), (date(2023, 2, 18), 28.0)]),
    ("2023-24", [(date(2023, 12, 2), 36.0), (date(2024, 1, 6), 54.5), (date(2024, 2, 3), 33.0)]),
    ("2024-25", [(date(2024, 11, 23), 52.0), (date(2024, 12, 21), 80.0), (date(2025, 1, 25), 68.5), (date(2025, 2, 15), 31.0)]),
    ("2025-26", [(date(2025, 11, 22), 58.0), (date(2025, 12, 20), 86.5), (date(2026, 1, 24), 74.0), (date(2026, 2, 14), 35.5)]),
]

NOTES = {
    (2021, 11): "First picking of the season, mostly the older arabica rows.",
    (2022, 2): "Last pass, small cherries only.",
    (2023, 12): "Late start, the dry spell held the cherries back.",
    (2024, 2): "Short season this year.",
    (2024, 12): "Best picking so far, the 2019 trees are bearing now.",
    (2026, 2): "Season done. Pruned the lower rows after this.",
}

GRADES = ["Grade A", "Grade A", "Grade A", "Grade B"]


def _trees(rng: Random) -> list[dict]:
    """12 trees: 8 Arabica planted 2015 to 2019, 4 Robusta from 2018."""
    trees = []
    planted = [2015, 2015, 2016, 2016, 2017, 2018, 2019, 2019, 2018, 2018, 2019, 2020]
    kinds = ["arabica"] * 8 + ["robusta"] * 4
    for i, (year, kind) in enumerate(zip(planted, kinds)):
        trees.append({
            "name": kind.capitalize(),
            "type": kind,
            "date_planted": date(year, rng.choice([5, 6, 7]), rng.randint(1, 28)),
            # Rows about 3 m apart, trees about 2.5 m along the row
            "coordinate": f"{FARM_LAT + (i // 4) * 0.000027:.6f},{FARM_LONG + (i % 4) * 0.000024:.6f}",
            "leaf_attributes": rng.sample(["glossy_surface", "wavy_edges", "dark_green", "pointed_tip", "broad_leaf"], 2),
        })
    return trees


def main() -> None:
    password = os.environ.get("TEMP_OWNER_PASSWORD")
    if not password:
        sys.exit("Set TEMP_OWNER_PASSWORD (see backend/.env.local).")

    app = create_app()
    with app.app_context():
        uri = app.config["SQLALCHEMY_DATABASE_URI"]
        if "localhost" not in uri and "127.0.0.1" not in uri:
            sys.exit(f"Refusing to seed a non-local database: {uri}")

        old = User.query.filter_by(email=EMAIL).first()
        if old:
            db.session.delete(old)
            db.session.commit()
            print(f"Removed the earlier {EMAIL} and its data.")

        rng = Random(2021)
        created = date(2021, 6, 14)
        owner = User(
            first_name="Lito", last_name="Dulnuan", email=EMAIL,
            hashed_password=generate_password_hash(password),
            type=UserType.FARM_OWNER, date_created=created, is_active=True,
            phone_number="09171234567", address="Sitio Paoay", city_province="Atok, Benguet",
        )
        db.session.add(owner)
        db.session.flush()

        farm = Farm(
            farm_owner_id=owner.user_id, name=FARM_NAME, code=new_farm_code(FARM_NAME),
            altitude=1900, size=1.5, address=ADDRESS,
            coordinate=f"{FARM_LAT},{FARM_LONG}",
            processes="Washed", farming_practices="Shade-grown under pine and alnus; organic compost; hand-picked.",
        )
        db.session.add(farm)
        db.session.flush()

        trees = _trees(rng)
        counts = {"arabica": 0, "robusta": 0}
        for day, tree in enumerate(trees, start=1):
            # Arabica and Robusta count separately (A1, A2... and R1, R2...)
            variety = "robusta" if tree.get("type") == "robusta" else "arabica"
            counts[variety] += 1
            db.session.add(CoffeeTree(
                farm_id=farm.farm_id, tree_number=counts[variety], date_documented=created + timedelta(days=day), **tree,
            ))
        farm.next_arabica_number = counts["arabica"] + 1
        farm.next_robusta_number = counts["robusta"] + 1

        def log(day: date, title: str, description: str, category: str, farm_id=None):
            db.session.add(ActivityLog(
                user_id=owner.user_id, farm_id=farm_id, title=title, description=description,
                date=day, time=time(rng.randint(6, 17), rng.randint(0, 59)), category=category,
            ))

        log(created, "Farmer Signup Successful", "Your account was created successfully.", "signup")
        log(created, f"Farm added - {FARM_NAME}", f"{FARM_NAME} was registered.", "farm", farm.farm_id)
        for number, tree in enumerate(trees, start=1):
            log(created + timedelta(days=number), f"New plant added - {tree['name']}",
                f"A new {tree['type']} tree was documented on {FARM_NAME}.", "tree", farm.farm_id)

        for _, pickings in SEASONS:
            for i, (day, kg) in enumerate(pickings):
                db.session.add(HarvestRecord(
                    farm_id=farm.farm_id, raw_yield=kg, unit="kg", harvest_date=day, date_created=day,
                    quality_grade=GRADES[i % len(GRADES)], harvest_method="Hand-picked",
                    notes=NOTES.get((day.year, day.month), ""),
                ))
                log(day, f"Harvest logged - {kg:g} kg", f"{kg:g} kg recorded against {FARM_NAME}.", "record", farm.farm_id)

        db.session.commit()
        totals = [sum(kg for _, kg in p) for _, p in SEASONS]
        print(f"Added {EMAIL} (user {owner.user_id}), farm {farm.code} with {len(trees)} trees, "
              f"{sum(len(p) for _, p in SEASONS)} harvests over {len(SEASONS)} seasons: "
              + ", ".join(f"{label} {t:g} kg" for (label, _), t in zip(SEASONS, totals)))


if __name__ == "__main__":
    main()
