"""Simulated BeanChilling users for the load test.

Three kinds of user, mixed the way we expect real use to be:
- FarmOwner (most of the traffic): signs in, checks Home, opens farms, trees
  and harvests, sometimes adds a tree, logs a harvest, exports a farm or asks
  the classifier about a leaf photo.
- Guest: browses farms without an account, opens farm pages and scans a tree.
- Admin: the admin panel's pages.

Each simulated user waits 1-5 s between actions, like a person reading the
screen. Photo uploads are left out: they go straight to Dropbox, not through
our server.

The load comes in steps (LOADTEST_STEPS users, LOADTEST_STEP_SECONDS each).
Requests from the first LOADTEST_WARMUP_SECONDS of every step are not counted,
so each step is measured once its users are all running. At the end the
per-step numbers are written to LOADTEST_SUMMARY (JSON) for run_loadtest.py.
"""
import itertools
import json
import os
import random
import time
from datetime import date, timedelta
from pathlib import Path

from locust import HttpUser, LoadTestShape, between, events, task

ACCOUNTS_PATH = Path(os.environ.get("LOADTEST_ACCOUNTS", "results/accounts.json"))
ACCOUNTS = json.loads(ACCOUNTS_PATH.read_text(encoding="utf-8"))
LEAF_PHOTO = (ACCOUNTS_PATH.parent / "leaf.jpg").read_bytes() if (ACCOUNTS_PATH.parent / "leaf.jpg").exists() else None

STEPS = [int(n) for n in os.environ.get("LOADTEST_STEPS", "10,25,50,100").split(",")]
STEP_SECONDS = int(os.environ.get("LOADTEST_STEP_SECONDS", "60"))
WARMUP_SECONDS = int(os.environ.get("LOADTEST_WARMUP_SECONDS", "15"))
CLASSIFY = os.environ.get("LOADTEST_CLASSIFY", "1") == "1"
SUMMARY_PATH = os.environ.get("LOADTEST_SUMMARY")
STOP_ON_FAIL = os.environ.get("LOADTEST_STOP_ON_FAIL", "0") == "1"
MAX_P95_MS = float(os.environ.get("LOADTEST_MAX_P95_MS", "1000"))
MAX_ERROR_PCT = float(os.environ.get("LOADTEST_MAX_ERROR_PCT", "1"))
# New users per second when a step starts (each one signs in)
SPAWN_RATE = float(os.environ.get("LOADTEST_SPAWN_RATE", "10"))
# Seconds a request may take before it counts as failed
REQUEST_TIMEOUT = float(os.environ.get("LOADTEST_REQUEST_TIMEOUT", "10"))

_next_owner = itertools.count()
_started_at: float | None = None
# step index -> list of (name, response time ms, ok)
_samples: dict[int, list[tuple[str, float, bool]]] = {}


def _current_step() -> tuple[int, bool]:
    """The step running now, and whether we are past its warm-up."""
    elapsed = time.monotonic() - (_started_at or time.monotonic())
    index = min(int(elapsed // STEP_SECONDS), len(STEPS) - 1)
    return index, (elapsed - index * STEP_SECONDS) >= WARMUP_SECONDS


@events.test_start.add_listener
def _on_start(**_):
    global _started_at
    _started_at = time.monotonic()


@events.request.add_listener
def _on_request(name, response_time, exception, **_):
    if _started_at is None:
        return
    index, measured = _current_step()
    if measured:
        _samples.setdefault(index, []).append((name, response_time, exception is None))


def _percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, int(round(pct / 100 * (len(ordered) - 1))))]


def _summarise() -> dict:
    measured_seconds = max(STEP_SECONDS - WARMUP_SECONDS, 1)
    steps = []
    for index, users in enumerate(STEPS):
        if index not in _samples:
            continue  # never reached (find-limit stopped before it)
        samples = _samples[index]
        times = [rt for _, rt, _ in samples]
        failures = sum(1 for _, _, ok in samples if not ok)
        by_name: dict[str, list[tuple[float, bool]]] = {}
        for name, rt, ok in samples:
            by_name.setdefault(name, []).append((rt, ok))
        steps.append({
            "users": users,
            "passed": step_passes(index),
            "requests": len(samples),
            "requests_per_second": round(len(samples) / measured_seconds, 2),
            # Stays roughly flat while every user is being served; a drop
            # means users are waiting instead of working
            "requests_per_second_per_user": round(len(samples) / measured_seconds / users, 3),
            "failures": failures,
            "error_rate_pct": round(100 * failures / len(samples), 2) if samples else 0.0,
            "p50_ms": round(_percentile(times, 50)),
            "p95_ms": round(_percentile(times, 95)),
            "p99_ms": round(_percentile(times, 99)),
            "max_ms": round(max(times)) if times else 0,
            "endpoints": {
                name: {
                    "requests": len(rows),
                    "p95_ms": round(_percentile([rt for rt, _ in rows], 95)),
                    "failures": sum(1 for _, ok in rows if not ok),
                }
                for name, rows in sorted(by_name.items())
            },
        })
    return {
        "step_seconds": STEP_SECONDS, "warmup_seconds": WARMUP_SECONDS, "classify": CLASSIFY,
        "targets": {"max_p95_ms": MAX_P95_MS, "max_error_pct": MAX_ERROR_PCT},
        "steps": steps,
    }


@events.quitting.add_listener
def _on_quit(**_):
    if SUMMARY_PATH:
        Path(SUMMARY_PATH).write_text(json.dumps(_summarise(), indent=2), encoding="utf-8")


def step_passes(index: int) -> bool:
    """Whether a finished step met the targets (LOADTEST_MAX_P95_MS, LOADTEST_MAX_ERROR_PCT)."""
    samples = _samples.get(index, [])
    if not samples:
        return False
    p95 = _percentile([rt for _, rt, _ in samples], 95)
    error_pct = 100 * sum(1 for _, _, ok in samples if not ok) / len(samples)
    return p95 <= MAX_P95_MS and error_pct <= MAX_ERROR_PCT


class StepLoad(LoadTestShape):
    """10 users for a minute, then 25, then 50... then stop. With
    LOADTEST_STOP_ON_FAIL=1 (find-limit mode) it also stops right after the
    first step that misses the targets, since the steps after it would only
    pile more load on a server that is already past its limit."""

    def tick(self):
        elapsed = self.get_run_time()
        index = int(elapsed // STEP_SECONDS)
        if index >= len(STEPS):
            return None
        if STOP_ON_FAIL and index > 0 and not step_passes(index - 1):
            return None
        return STEPS[index], SPAWN_RATE


def _random_farm() -> int:
    return random.choice(ACCOUNTS["farm_ids"])


def _random_tree() -> int:
    return random.randint(1, max(ACCOUNTS["tree_count"], 1))


class TimedUser(HttpUser):
    """Every request gives up after REQUEST_TIMEOUT seconds and counts as a
    failure. Without this, a user stuck waiting for a connection (waitress
    serves at most 100 at once) never finishes a request, so it never shows
    up in the numbers and an overloaded step looks healthy."""

    abstract = True

    def on_start(self):
        send = self.client.request

        def request_with_timeout(method, url, **kwargs):
            kwargs.setdefault("timeout", (5, REQUEST_TIMEOUT))
            return send(method, url, **kwargs)

        self.client.request = request_with_timeout


class FarmOwner(TimedUser):
    weight = 6
    wait_time = between(1, 5)

    def on_start(self):
        super().on_start()
        account = ACCOUNTS["owners"][next(_next_owner) % len(ACCOUNTS["owners"])]
        self.farm_ids = account["farm_ids"]
        response = self.client.post(
            "/api/auth/login", json={"email": account["email"], "password": ACCOUNTS["password"]},
            name="POST /api/auth/login",
        )
        token = response.json().get("access_token") if response.ok else None
        self.headers = {"Authorization": f"Bearer {token}"} if token else {}

    @property
    def farm(self) -> int:
        return random.choice(self.farm_ids)

    @task(10)
    def home(self):
        self.client.get("/api/dashboard", headers=self.headers, name="GET /api/dashboard")

    @task(8)
    def my_farms(self):
        self.client.get("/api/farms", headers=self.headers, name="GET /api/farms (owner)")

    @task(8)
    def open_farm(self):
        farm = self.farm
        self.client.get(f"/api/farms/{farm}", headers=self.headers, name="GET /api/farms/[id] (owner)")
        self.client.get(f"/api/farms/{farm}/coffee-trees", headers=self.headers, name="GET /api/farms/[id]/coffee-trees")
        self.client.get(f"/api/farms/{farm}/boundary", headers=self.headers, name="GET /api/farms/[id]/boundary")

    @task(4)
    def harvest_overview(self):
        self.client.get("/api/harvests/overview", headers=self.headers, name="GET /api/harvests/overview")

    @task(4)
    def harvest_list(self):
        self.client.get("/api/harvests", headers=self.headers, name="GET /api/harvests")

    @task(4)
    def activity(self):
        self.client.get("/api/activity-logs", headers=self.headers, name="GET /api/activity-logs")

    @task(2)
    def add_tree(self):
        farm = self.farm
        # On the farm itself (within about 90 m of its pin), like a real tree
        lat, lng = ACCOUNTS["farm_centres"][str(farm)]
        self.client.post(
            f"/api/farms/{farm}/coffee-trees",
            json={
                "type": random.choice(["arabica", "arabica", "robusta"]),
                "date_planted": (date.today() - timedelta(days=random.randint(100, 3000))).isoformat(),
                "lat": lat + random.uniform(-0.0008, 0.0008),
                "lng": lng + random.uniform(-0.0008, 0.0008),
            },
            headers=self.headers, name="POST /api/farms/[id]/coffee-trees",
        )

    @task(2)
    def log_harvest(self):
        self.client.post(
            "/api/harvests",
            json={
                "farm_id": self.farm,
                "harvest_date": (date.today() - timedelta(days=random.randint(0, 60))).isoformat(),
                "quantity": round(random.uniform(5, 300), 1),
            },
            headers=self.headers, name="POST /api/harvests",
        )

    @task(1)
    def export_farm(self):
        self.client.get(f"/api/farms/{self.farm}/export", headers=self.headers, name="GET /api/farms/[id]/export")

    @task(1)
    def classify_leaf(self):
        if not (CLASSIFY and LEAF_PHOTO):
            return
        self.client.post(
            "/api/leaf-classifications", files={"leaf_image": ("leaf.jpg", LEAF_PHOTO, "image/jpeg")},
            headers=self.headers, name="POST /api/leaf-classifications",
        )


class Guest(TimedUser):
    weight = 3
    wait_time = between(1, 5)

    @task(6)
    def browse(self):
        self.client.get("/api/farms", name="GET /api/farms (guest)")

    @task(2)
    def browse_filtered(self):
        self.client.get("/api/farms", params={"variety": "robusta"}, name="GET /api/farms?filters (guest)")

    @task(6)
    def farm_page(self):
        farm = _random_farm()
        self.client.get(f"/api/farms/{farm}", name="GET /api/farms/[id] (guest)")
        self.client.get(f"/api/farms/info/{farm}", name="GET /api/farms/info/[id]")
        self.client.get(f"/api/farms/{farm}/harvest-summary", name="GET /api/farms/[id]/harvest-summary")
        self.client.get(f"/api/farms/{farm}/coffee-trees", name="GET /api/farms/[id]/coffee-trees")

    @task(2)
    def scan_tree(self):
        self.client.get(f"/api/coffee-trees/{_random_tree()}", name="GET /api/coffee-trees/[id] (QR scan)")


class Admin(TimedUser):
    weight = 1
    wait_time = between(2, 6)

    def on_start(self):
        super().on_start()
        response = self.client.post(
            "/api/admin/auth/login", json={"email": ACCOUNTS["admin_email"], "password": ACCOUNTS["password"]},
            name="POST /api/admin/auth/login",
        )
        token = response.json().get("access_token") if response.ok else None
        self.headers = {"Authorization": f"Bearer {token}"} if token else {}

    @task(3)
    def dashboard(self):
        self.client.get("/api/admin/dashboard/summary", headers=self.headers, name="GET /api/admin/dashboard/summary")

    @task(2)
    def users(self):
        self.client.get("/api/admin/management/users", headers=self.headers, name="GET /api/admin/management/users")

    @task(2)
    def farms(self):
        self.client.get("/api/admin/management/farms", headers=self.headers, name="GET /api/admin/management/farms")

    @task(2)
    def farm_details(self):
        farm = _random_farm()
        base = "/api/admin/management/farms"
        self.client.get(f"{base}/{farm}", headers=self.headers, name="GET /api/admin/management/farms/[id]")
        self.client.get(f"{base}/{farm}/trees", headers=self.headers, name="GET /api/admin/management/farms/[id]/trees")
        self.client.get(f"{base}/{farm}/harvests", headers=self.headers, name="GET /api/admin/management/farms/[id]/harvests")

    @task(2)
    def activity_logs(self):
        self.client.get("/api/admin/monitoring/act-logs", headers=self.headers, name="GET /api/admin/monitoring/act-logs")
