"""Fills an empty load-test database with farms, trees, harvests and accounts.

Run it with the backend's Python (it imports the backend app). run_loadtest.py
calls it for you; to run it by hand:

    cd backend
    set DATABASE_URL=mysql+pymysql://root:@localhost:3306/beanchilling_loadtest
    python ../loadtest/seed.py --out ../loadtest/results/accounts.json

Every account shares one password (LOADTEST_PASSWORD) so the hash is worked
out once, not thousands of times. The script refuses any database whose name
does not end in "_loadtest", so it can't write into the real one.
"""
import argparse
import io
import json
import os
import random
import sys
from datetime import date, datetime, time, timedelta
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import func, insert  # noqa: E402
from werkzeug.security import generate_password_hash  # noqa: E402

from app import create_app  # noqa: E402
from app.extensions import db  # noqa: E402
from app.models.activity_log import ActivityLog  # noqa: E402
from app.models.coffee_tree import CoffeeTree  # noqa: E402
from app.models.farm import Farm  # noqa: E402
from app.models.harvest_record import HarvestRecord  # noqa: E402
from app.models.user import User, UserType  # noqa: E402

LOADTEST_PASSWORD = "loadtest-2026"
ADMIN_EMAIL = "admin@loadtest.local"

# Benguet-ish area, so maps and the nearby-farm benchmark behave like real data
BASE_LAT, BASE_LNG = 16.40, 120.60
MUNICIPALITIES = ["La Trinidad", "Atok", "Kapangan", "Tublay", "Itogon", "Baguio City"]

PROFILES = {
    # About today's live data
    "small": dict(owners=60, farms=10, trees_per_farm=12, harvests_per_farm=6),
    # Many owners, a few hundred farms, a lot of trees: where slow queries show up
    "large": dict(owners=200, farms=200, trees_per_farm=100, harvests_per_farm=25),
}


def database_name(url: str) -> str:
    return url.rsplit("/", 1)[-1].split("?", 1)[0]


def check_safe(url: str) -> None:
    if not database_name(url).endswith("_loadtest"):
        sys.exit(f"Refusing to seed '{database_name(url)}': the database name must end in _loadtest.")


def seed(owners: int, farms: int, trees_per_farm: int, harvests_per_farm: int, rng: random.Random,
         write: bool = True) -> dict:
    """Builds the test data and, with write=True, inserts it. With write=False
    nothing touches a database: the same accounts file comes out (same seed,
    same profile), for a load test against a server seeded elsewhere."""
    today = date.today()
    password_hash = generate_password_hash(LOADTEST_PASSWORD) if write else ""
    # The migrations already add the default admin, so start after existing ids.
    # Owner number i (owner{i}@loadtest.local) is user base + i.
    base = (db.session.query(func.max(User.user_id)).scalar() or 0) if write else 0

    user_rows = [
        dict(
            user_id=base + i,
            first_name=f"Owner{i}",
            last_name="Loadtest",
            email=f"owner{i}@loadtest.local",
            hashed_password=password_hash,
            type=UserType.FARM_OWNER,
            date_created=today - timedelta(days=rng.randint(0, 365)),
            is_active=True,
            phone_number=f"0917{i:07d}",
            show_contact=True,
        )
        for i in range(1, owners + 1)
    ]
    admin_id = base + owners + 1
    user_rows.append(dict(
        user_id=admin_id, first_name="Admin", last_name="Loadtest", email=ADMIN_EMAIL,
        hashed_password=password_hash, type=UserType.SYSTEM_ADMINISTRATOR,
        date_created=today, is_active=True, show_contact=False,
    ))
    if write:
        db.session.execute(insert(User), user_rows)

    farm_rows, tree_rows, harvest_rows, log_rows = [], [], [], []
    farms_by_owner: dict[int, list[int]] = {}
    tree_id = 0
    for farm_id in range(1, farms + 1):
        owner_number = (farm_id - 1) % owners + 1
        owner_id = base + owner_number
        farms_by_owner.setdefault(owner_number, []).append(farm_id)
        lat = BASE_LAT + rng.uniform(-0.25, 0.25)
        lng = BASE_LNG + rng.uniform(-0.25, 0.25)
        counts = {"arabica": 0, "robusta": 0}
        for _ in range(trees_per_farm):
            tree_id += 1
            variety = "robusta" if rng.random() < 0.3 else "arabica"
            counts[variety] += 1
            planted = today - timedelta(days=rng.randint(200, 4000))
            tree_rows.append(dict(
                tree_id=tree_id, farm_id=farm_id, name=None, type=variety,
                date_planted=planted, date_documented=planted + timedelta(days=30),
                coordinate=f"{lat + rng.uniform(-0.0008, 0.0008):.6f},{lng + rng.uniform(-0.0008, 0.0008):.6f}",
                tree_number=counts[variety], leaf_attributes=["glossy_surface"],
                height_cm=rng.randint(80, 300), vigor=rng.choice(["low", "medium", "high"]),
            ))
        farm_rows.append(dict(
            farm_id=farm_id, farm_owner_id=owner_id, name=f"Loadtest Farm {farm_id}",
            code=f"LT{farm_id:03d}-01", size=round(rng.uniform(0.5, 12), 2),
            address=f"{rng.choice(MUNICIPALITIES)}, Benguet", coordinate=f"{lat:.6f},{lng:.6f}",
            processes="Washed", farming_practices="Organic",
            varieties=["arabica", "robusta"] if counts["robusta"] else ["arabica"],
            processing_methods=["washed"],
            next_arabica_number=counts["arabica"] + 1, next_robusta_number=counts["robusta"] + 1,
        ))
        for _ in range(harvests_per_farm):
            harvested = today - timedelta(days=rng.randint(1, 1500))
            harvest_rows.append(dict(
                farm_id=farm_id, raw_yield=round(rng.uniform(5, 800), 2), harvest_date=harvested,
                date_created=harvested, unit="kg",
            ))
        for _ in range(5):
            log_rows.append(dict(
                user_id=owner_id, farm_id=farm_id, title="Tree Added", description="Seeded for the load test.",
                date=today - timedelta(days=rng.randint(0, 90)), time=time(rng.randint(0, 23), rng.randint(0, 59)),
                category="tree",
            ))

    # Owners above the farm count still get one farm each, so every simulated
    # owner has something to work on
    next_farm = farms
    for owner_number in range(1, owners + 1):
        if owner_number in farms_by_owner:
            continue
        next_farm += 1
        farms_by_owner[owner_number] = [next_farm]
        farm_rows.append(dict(
            farm_id=next_farm, farm_owner_id=base + owner_number, name=f"Loadtest Farm {next_farm}",
            code=f"LT{next_farm:03d}-01", address="La Trinidad, Benguet",
            coordinate=f"{BASE_LAT:.6f},{BASE_LNG:.6f}", varieties=["arabica"],
            next_arabica_number=1, next_robusta_number=1,
        ))

    if write:
        db.session.execute(insert(Farm), farm_rows)
        for start in range(0, len(tree_rows), 5000):
            db.session.execute(insert(CoffeeTree), tree_rows[start:start + 5000])
        if harvest_rows:
            db.session.execute(insert(HarvestRecord), harvest_rows)
        if log_rows:
            db.session.execute(insert(ActivityLog), log_rows)
        db.session.commit()

    return {
        "password": LOADTEST_PASSWORD,
        "admin_email": ADMIN_EMAIL,
        "owners": [
            {"email": f"owner{i}@loadtest.local", "farm_ids": farms_by_owner[i]} for i in range(1, owners + 1)
        ],
        "farm_ids": [row["farm_id"] for row in farm_rows],
        # Where each farm is, so new trees in the test go on their own farm
        "farm_centres": {str(row["farm_id"]): [float(v) for v in row["coordinate"].split(",")] for row in farm_rows},
        "tree_count": tree_id,
        "counts": {
            "owners": owners, "farms": len(farm_rows), "trees": tree_id,
            "harvests": len(harvest_rows), "activity_logs": len(log_rows),
        },
    }


def write_leaf_photo(path: Path, rng: random.Random) -> None:
    """A green 1600x1200 JPEG at quality 80, the size the app uploads. The
    classifier's work depends on the image size, not on what is in it."""
    from PIL import Image, ImageDraw

    image = Image.new("RGB", (1600, 1200), (34, 90, 40))
    draw = ImageDraw.Draw(image)
    for _ in range(400):
        x, y = rng.randint(0, 1600), rng.randint(0, 1200)
        shade = rng.randint(60, 160)
        draw.ellipse((x, y, x + rng.randint(20, 120), y + rng.randint(10, 60)), fill=(20, shade, 30))
    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=80)
    path.write_bytes(buffer.getvalue())


def _server_url(url: str):
    """The same connection without a database name, to create or drop one."""
    from sqlalchemy.engine import URL, make_url

    parsed = make_url(url)
    return parsed.database, URL.create(
        parsed.drivername, username=parsed.username, password=parsed.password,
        host=parsed.host, port=parsed.port, query=parsed.query,
    )


def reset_database(url: str) -> None:
    """Drops and recreates the load-test database, then runs every migration,
    so the schema is exactly what `flask db upgrade` gives the real server."""
    from flask_migrate import upgrade
    from sqlalchemy import create_engine, text

    name, server = _server_url(url)
    engine = create_engine(server)
    with engine.connect() as conn:
        conn.execute(text(f"DROP DATABASE IF EXISTS `{name}`"))
        conn.execute(text(f"CREATE DATABASE `{name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"))
    engine.dispose()

    app = create_app()
    with app.app_context():
        upgrade(directory=str(BACKEND_DIR / "migrations"))


def drop_database(url: str) -> None:
    from sqlalchemy import create_engine, text

    name, server = _server_url(url)
    engine = create_engine(server)
    with engine.connect() as conn:
        conn.execute(text(f"DROP DATABASE IF EXISTS `{name}`"))
    engine.dispose()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--reset", action="store_true", help="drop, recreate and migrate the database first")
    parser.add_argument("--drop", action="store_true", help="only drop the load-test database, then exit")
    parser.add_argument("--profile", choices=PROFILES, default="large")
    parser.add_argument("--owners", type=int, help="at least as many as the most simulated owners at once")
    parser.add_argument("--out", help="where to write the accounts file for the load test")
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--accounts-only", action="store_true",
                        help="write the accounts file only, touching no database (for a remote test)")
    args = parser.parse_args()

    if args.accounts_only:
        if not args.out:
            parser.error("--out is required")
        sizes = dict(PROFILES[args.profile])
        if args.owners:
            sizes["owners"] = max(sizes["owners"], args.owners)
        rng = random.Random(args.seed)
        result = seed(rng=rng, write=False, **sizes)
        out = Path(args.out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(result, indent=2), encoding="utf-8")
        write_leaf_photo(out.parent / "leaf.jpg", rng)
        print("Accounts file for:", ", ".join(f"{v} {k}" for k, v in result["counts"].items()))
        return

    url = os.environ.get("DATABASE_URL", "")
    check_safe(url)
    if args.drop:
        drop_database(url)
        return
    if not args.out:
        parser.error("--out is required")
    if args.reset:
        reset_database(url)
    sizes = dict(PROFILES[args.profile])
    if args.owners:
        sizes["owners"] = max(sizes["owners"], args.owners)

    rng = random.Random(args.seed)
    app = create_app()
    with app.app_context():
        if db.session.query(User).filter(User.email.like("%@loadtest.local")).count():
            sys.exit("The load-test database already has load-test accounts; run with --reset.")
        result = seed(rng=rng, **sizes)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, indent=2), encoding="utf-8")
    write_leaf_photo(out.parent / "leaf.jpg", rng)
    print("Seeded:", ", ".join(f"{v} {k}" for k, v in result["counts"].items()))


if __name__ == "__main__":
    main()
