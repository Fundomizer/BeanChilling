"""Pages anyone can open must not get slower as farms are added.

These count the SQL queries a request makes with a few farms and with many.
The count has to stay the same: a request that runs one query per farm (or
loads every tree in the database) is fine with a handful of test farms and
falls over with real data, which is what the load test found on the farm
outline and the guest farm list."""
from datetime import date, timedelta

import pytest
from sqlalchemy import event

from app.models import Farm, HarvestRecord, User
from app.models.coffee_tree import CoffeeTree


@pytest.fixture
def run_queries(db):
    """Runs a request and returns the SQL statements it sent."""
    def run(call):
        seen = []

        def record(_conn, _cursor, statement, *_args, **_kwargs):
            seen.append(statement)

        event.listen(db.engine, "before_cursor_execute", record)
        try:
            response = call()
        finally:
            event.remove(db.engine, "before_cursor_execute", record)
        assert response.status_code == 200
        return seen

    return run


@pytest.fixture
def count_queries(run_queries):
    return lambda call: len(run_queries(call))


def _add_farms(db, count, start=1, trees_each=4):
    if db.session.get(User, 1) is None:
        db.session.add(User(user_id=1, first_name="Maria", last_name="Santos", email="maria@samcis.test",
                            hashed_password="x", type="farm_owner"))
    for farm_id in range(start, start + count):
        db.session.add(Farm(farm_id=farm_id, farm_owner_id=1, name=f"Farm {farm_id}", code=f"F{farm_id:03d}-01"))
        # Every farm on top of the others, so they are all neighbours
        for i in range(trees_each):
            db.session.add(CoffeeTree(farm_id=farm_id, type="arabica", tree_number=i + 1,
                                      coordinate=f"{16.4 + i * 0.00005:.6f},{120.6 + farm_id * 0.00005:.6f}"))
        db.session.add(HarvestRecord(farm_id=farm_id, raw_yield=50, unit="kg",
                                     harvest_date=date.today() - timedelta(days=200)))
    db.session.commit()


def test_a_farm_outline_takes_the_same_queries_however_many_farms_there_are(client, db, count_queries):
    _add_farms(db, 3)
    few = count_queries(lambda: client.get("/api/farms/1/boundary"))

    _add_farms(db, 30, start=4)
    many = count_queries(lambda: client.get("/api/farms/1/boundary"))

    assert many == few


def test_the_guest_farm_list_does_not_load_every_tree_and_harvest(client, db, run_queries):
    # The tree counts come from SQL; the list itself shows no trees or harvests
    _add_farms(db, 30)

    statements = run_queries(lambda: client.get("/api/farms"))

    loads_rows_from = [s for s in statements if s.lstrip().upper().startswith(("SELECT COFFEE_TREE.", "SELECT HARVEST_RECORD."))]
    assert loads_rows_from == []


def test_the_harvest_month_filter_takes_the_same_queries_however_many_farms_there_are(client, db, count_queries):
    _add_farms(db, 3)
    month = date.today().month
    few = count_queries(lambda: client.get(f"/api/farms?harvest_month={month}"))

    _add_farms(db, 30, start=4)
    many = count_queries(lambda: client.get(f"/api/farms?harvest_month={month}"))

    assert many == few
