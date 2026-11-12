"""Load the SAMCIS sample account (3 farms, 260 trees, 3 harvest seasons).

The data is in scripts/sample_data/samcis_sample_farms.json:
- Owner samcis.sample@example.test
- Oval Farm OF-01 (120 Arabica), Canteen Farm CF-01 (80 Robusta) and
  Fountain Farm FF-01 (60 Arabica), all at SLU Maryheights Campus,
  Bakakeng Road, Baguio City
- Harvests for 2023/24, 2024/25 and 2025/26, simulated from PSA OpenSTAT
  Arabica and Robusta yields (CC BY 4.0). Every harvest's note says so.

Works on any migration level from the team's v0.6 on: it only writes the
columns the target database actually has, so a server without the
harvest_time column just gets the harvests without a time.

Run from `backend/`, with DATABASE_URL (or .env.local) pointing at the
server's database:

    SAMPLE_OWNER_PASSWORD=... .env/bin/python scripts/seed_sample_farms.py           # dry run
    SAMPLE_OWNER_PASSWORD=... .env/bin/python scripts/seed_sample_farms.py --apply   # write

Running it again replaces the earlier sample account and its farms (trees,
harvests and activity log rows go with the farms through ON DELETE CASCADE).
Nothing else in the database is touched.
"""
import argparse
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import inspect, text  # noqa: E402
from werkzeug.security import generate_password_hash  # noqa: E402

from app import create_app  # noqa: E402
from app.extensions import db  # noqa: E402

DATA_FILE = Path(__file__).resolve().parent / "sample_data" / "samcis_sample_farms.json"


def _insert(conn, table: str, columns: set[str], row: dict) -> int:
    """Insert only the keys the target table has; returns the new id."""
    values = {k: v for k, v in row.items() if k in columns}
    names = ", ".join(f"`{k}`" for k in values)
    params = ", ".join(f":{k}" for k in values)
    result = conn.execute(text(f"INSERT INTO `{table}` ({names}) VALUES ({params})"), values)
    return result.lastrowid


def _free_code(conn, code: str) -> str:
    """Keep the sample farm code unless another farm on the server has it."""
    taken = {r[0] for r in conn.execute(text("SELECT code FROM farm WHERE code IS NOT NULL"))}
    if code not in taken:
        return code
    prefix = code.rsplit("-", 1)[0]
    n = 2
    while f"{prefix}-{n:02d}" in taken:
        n += 1
    return f"{prefix}-{n:02d}"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--apply", action="store_true", help="write to the database (default is a dry run)")
    args = parser.parse_args()

    password = os.environ.get("SAMPLE_OWNER_PASSWORD")
    if not password:
        sys.exit("Set SAMPLE_OWNER_PASSWORD first (it is not stored in this repo).")

    data = json.loads(DATA_FILE.read_text())
    email = data["owner"]["email"]

    app = create_app()
    with app.app_context():
        engine = db.engine
        insp = inspect(engine)
        cols = {t: {c["name"] for c in insp.get_columns(t)} for t in ("user", "farm", "coffee_tree", "harvest_record", "activity_log")}
        with engine.connect() as conn:
            revision = conn.execute(text("SELECT version_num FROM alembic_version")).scalar()
            old = conn.execute(text("SELECT user_id FROM `user` WHERE email = :e"), {"e": email}).scalar()

        print(f"Database: {engine.url.render_as_string(hide_password=True)}")
        print(f"Migration level: {revision}")
        if "harvest_time" not in cols["harvest_record"]:
            print("No harvest_time column here: harvests go in without a time of day.")
        print(f"Earlier sample account: {'yes, will be replaced' if old else 'none'}")
        print("Will add: " + ", ".join(
            f"{f['farm']['name']} {f['farm']['code']} ({len(f['trees'])} trees, {len(f['harvests'])} harvests)"
            for f in data["farms"]))

        if not args.apply:
            print("Dry run only. Add --apply to write.")
            return

        with engine.begin() as conn:
            if old:
                # Farms only lose their owner (SET NULL) when the user goes,
                # so remove the sample farms first; their rows cascade.
                conn.execute(text("DELETE FROM farm WHERE farm_owner_id = :u"), {"u": old})
                conn.execute(text("DELETE FROM `user` WHERE user_id = :u"), {"u": old})

            owner = dict(data["owner"], hashed_password=generate_password_hash(password))
            user_id = _insert(conn, "user", cols["user"], owner)
            for log in data["owner_logs"]:
                _insert(conn, "activity_log", cols["activity_log"], dict(log, user_id=user_id))

            for entry in data["farms"]:
                farm = dict(entry["farm"], farm_owner_id=user_id)
                farm["code"] = _free_code(conn, farm["code"])
                farm_id = _insert(conn, "farm", cols["farm"], farm)
                for tree in entry["trees"]:
                    _insert(conn, "coffee_tree", cols["coffee_tree"], dict(tree, farm_id=farm_id))
                for harvest in entry["harvests"]:
                    _insert(conn, "harvest_record", cols["harvest_record"], dict(harvest, farm_id=farm_id))
                for log in entry["logs"]:
                    _insert(conn, "activity_log", cols["activity_log"], dict(log, user_id=user_id, farm_id=farm_id))
                print(f"Added {farm['name']} as {farm['code']}.")

        print(f"Done: {email} (user {user_id}).")


if __name__ == "__main__":
    main()
