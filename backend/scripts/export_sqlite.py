"""Copy a local MySQL database into a SQLite file for the phone-only test APK.

The test APK runs this backend on the phone itself (see
frontend/android/app/src/embedded/), with its data in one SQLite file. This
builds that file from a local database, table by table, through the app's
own models, so the schema is the one the server expects. Run from `backend/`:

    .env/bin/python scripts/export_sqlite.py beanchilling_apktemp \\
        ../frontend/android/app/src/embedded/assets/beanchilling.sqlite

Only for a local database; the target file is replaced.
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import create_engine, inspect, text  # noqa: E402


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("Usage: export_sqlite.py <local mysql database> <target .sqlite file>")
    source_db, target = sys.argv[1], Path(sys.argv[2]).resolve()

    target.parent.mkdir(parents=True, exist_ok=True)
    target.unlink(missing_ok=True)
    os.environ["DATABASE_URL"] = f"sqlite:///{target}"

    from app import create_app
    from app.extensions import db

    source = create_engine(f"mysql+pymysql://root:@localhost:3306/{source_db}")
    app = create_app()
    with app.app_context():
        db.create_all()
        source_tables = set(inspect(source).get_table_names())
        with source.connect() as src, db.engine.begin() as dst:
            for table in db.metadata.sorted_tables:
                if table.name not in source_tables:
                    print(f"{table.name}: not in {source_db}, left empty")
                    continue
                rows = [dict(r._mapping) for r in src.execute(table.select())]
                if rows:
                    dst.execute(table.insert(), rows)
                print(f"{table.name}: {len(rows)} rows")

            # So `flask db` knows the schema is current
            revision = src.execute(text("SELECT version_num FROM alembic_version")).scalar()
            dst.execute(text("CREATE TABLE alembic_version (version_num VARCHAR(32) NOT NULL PRIMARY KEY)"))
            dst.execute(text("INSERT INTO alembic_version VALUES (:v)"), {"v": revision})
    print(f"Wrote {target}")


if __name__ == "__main__":
    main()
