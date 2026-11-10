"""One command for the BeanChilling load test.

    python run_loadtest.py                 # check: do we meet the targets at --target-users?
    python run_loadtest.py --find-limit    # keep adding users until the targets fail
    python run_loadtest.py --find-limit --remote https://<test copy>.trycloudflare.com

With --remote, nothing is started or seeded here: the simulated users go over
the internet to a test copy of the backend running elsewhere (the home server),
seeded there with `seed.py --reset` and the same --profile. This machine only
rebuilds the matching accounts file (`seed.py --accounts-only`).

What it does, start to finish:
 1. drops and recreates a separate *_loadtest MySQL database and runs the migrations
 2. fills it with test farms, trees, harvests and accounts (seed.py)
 3. starts a copy of the backend on it, the same way serve.py does (server.py)
 4. runs the simulated users in steps (locustfile.py)
 5. stops the backend, drops the test database, writes the report and
    exits 0 (pass) or 1 (fail), so it can run from a script or CI

The real database is never touched: every script refuses a database whose
name doesn't end in _loadtest. Results go to results/<date-time>/.
"""
import argparse
import importlib.util
import json
import os
import platform
import subprocess
import sys
import time
import urllib.request
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
BACKEND_DIR = HERE.parent / "backend"

CHECK_STEPS = "10,25,50,100"
FIND_LIMIT_STEPS = "10,25,50,75,100,150,200,300,400,500"


def find_backend_python(explicit: str | None) -> str:
    if explicit:
        # Absolute, because the backend steps run from inside backend/
        return str(Path(explicit).resolve())
    for venv in (".venv", "venv", ".env"):
        for rel in ("Scripts/python.exe", "bin/python"):
            candidate = BACKEND_DIR / venv / rel
            if candidate.exists():
                return str(candidate)
    sys.exit("Couldn't find the backend's virtual environment; pass --backend-python <path to its python>.")


def find_locust() -> list[str]:
    # find_spec, not import: importing locust patches the runtime (gevent)
    if importlib.util.find_spec("locust") is not None:
        return [sys.executable, "-m", "locust"]
    for rel in ("Scripts/python.exe", "bin/python"):
        candidate = HERE / ".venv" / rel
        if candidate.exists():
            return [str(candidate), "-m", "locust"]
    sys.exit("Locust isn't installed: python -m venv .venv, then .venv's pip install -r requirements.txt")


def wait_for_health(port: int, server: subprocess.Popen, timeout: float = 90) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if server.poll() is not None:
            sys.exit("The load-test backend stopped while starting; see server.log in the results folder.")
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=3) as response:
                if response.status == 200:
                    return
        except OSError:
            pass
        time.sleep(1)
    sys.exit("The load-test backend didn't answer /api/health in time; see server.log.")


def check_remote(url: str, seeded: dict) -> None:
    """The remote test copy answers and was seeded with the same profile."""
    try:
        with urllib.request.urlopen(f"{url}/api/health", timeout=20) as response:
            if response.status != 200:
                sys.exit(f"{url}/api/health answered {response.status}.")
        with urllib.request.urlopen(f"{url}/api/farms", timeout=60) as response:
            farms = json.loads(response.read())
    except OSError as error:
        sys.exit(f"Couldn't reach {url}: {error}")
    if len(farms) != seeded["counts"]["farms"] or not all((f.get("code") or "").startswith("LT") for f in farms):
        sys.exit(f"{url} has {len(farms)} farms, not the {seeded['counts']['farms']} load-test farms of this "
                 f"profile. Seed it with seed.py --reset and the same --profile (and never point this at the "
                 f"live server).")


def run(cmd: list[str], env: dict, log: Path | None = None, **kwargs) -> None:
    if log:
        with open(log, "a", encoding="utf-8") as handle:
            result = subprocess.run(cmd, env=env, stdout=handle, stderr=subprocess.STDOUT, **kwargs)
    else:
        result = subprocess.run(cmd, env=env, **kwargs)
    if result.returncode != 0:
        sys.exit(f"Failed: {' '.join(cmd)}" + (f" (see {log.name})" if log else ""))


def verdict(summary: dict, args) -> tuple[bool, str]:
    steps = summary["steps"]
    if not steps:
        return False, "No step finished; see locust.log."
    if args.find_limit:
        passed = 0
        for step in steps:
            if not step["passed"]:
                break
            passed = step["users"]
        failed = next((s for s in steps if not s["passed"]), None)
        if failed is None:
            return True, (f"No limit found: every step up to {steps[-1]['users']} users met the targets. "
                          f"Add bigger steps with --steps to go further.")
        if passed == 0:
            return False, f"Even the first step ({failed['users']} users) missed the targets."
        return True, (f"Limit: about {passed} users at once. At {failed['users']} users the slowest 5% took "
                      f"{failed['p95_ms']} ms and {failed['error_rate_pct']}% of requests failed.")
    relevant = [s for s in steps if s["users"] <= args.target_users]
    if not relevant or relevant[-1]["users"] != args.target_users:
        return False, f"No step ran at exactly {args.target_users} users; include it in --steps."
    failing = [s for s in relevant if not s["passed"]]
    if failing:
        s = failing[0]
        return False, (f"FAIL at {s['users']} users: slowest 5% took {s['p95_ms']} ms, "
                       f"{s['error_rate_pct']}% of requests failed.")
    return True, f"PASS: up to {args.target_users} users at once met the targets."


def write_report(out: Path, summary: dict, seeded: dict, args, ok: bool, message: str, commit: str) -> None:
    targets = summary["targets"]
    lines = [
        "# BeanChilling load test",
        "",
        f"**{message}**",
        "",
        f"- Date: {datetime.now():%Y-%m-%d %H:%M}",
        f"- Mode: {'find the limit' if args.find_limit else f'check at {args.target_users} users'}",
        f"- Targets: slowest 5% of requests (p95) under {targets['max_p95_ms']:.0f} ms, "
        f"under {targets['max_error_pct']:g}% errors",
        (f"- Backend: remote test copy at {args.remote} (its own code and settings); "
         f"load sent over the internet from {platform.node()}, load-test tool at commit {commit}"
         if args.remote else
         f"- Backend: commit {commit}, waitress with {args.threads} threads and up to {args.connection_limit} "
         f"connections, on {platform.node()} "
         f"({platform.system()} {platform.release()}, {os.cpu_count()} logical CPUs)"),
        f"- Data: " + ", ".join(f"{v} {k}" for k, v in seeded["counts"].items()) + f" (profile {args.profile})",
        f"- Each step: {summary['step_seconds']} s, first {summary['warmup_seconds']} s not counted; "
        f"leaf classification {'on' if summary['classify'] else 'off'}",
        ("- The simulated users ran on another machine and reached the backend over the internet."
         if args.remote else "- The simulated users ran on the same machine as the backend."),
        "- Requests taking over the timeout count as failures. \"Per user\" is requests/s divided by users: "
        "it stays about the same while every user is served and drops when users are left waiting.",
        "",
        "| Users | Result | Requests/s | Per user | p50 ms | p95 ms | p99 ms | Errors % |",
        "|---:|---|---:|---:|---:|---:|---:|---:|",
    ]
    for s in summary["steps"]:
        lines.append(f"| {s['users']} | {'pass' if s['passed'] else 'FAIL'} | {s['requests_per_second']} | "
                     f"{s['requests_per_second_per_user']} | "
                     f"{s['p50_ms']} | {s['p95_ms']} | {s['p99_ms']} | {s['error_rate_pct']} |")
    last = summary["steps"][-1] if summary["steps"] else None
    if last:
        lines += ["", f"## Slowest endpoints at {last['users']} users (p95)", "",
                  "| Endpoint | Requests | p95 ms | Failures |", "|---|---:|---:|---:|"]
        slowest = sorted(last["endpoints"].items(), key=lambda kv: kv[1]["p95_ms"], reverse=True)[:10]
        for name, e in slowest:
            lines.append(f"| `{name}` | {e['requests']} | {e['p95_ms']} | {e['failures']} |")
    lines += ["", "Full charts: `report.html` in this folder."]
    (out / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--find-limit", action="store_true", help="keep adding users until the targets fail")
    parser.add_argument("--target-users", type=int, default=50, help="check mode: users that must meet the targets")
    parser.add_argument("--max-p95-ms", type=float, default=1000)
    parser.add_argument("--max-error-pct", type=float, default=1.0)
    parser.add_argument("--steps", help=f"users per step (check: {CHECK_STEPS}; find-limit: {FIND_LIMIT_STEPS})")
    parser.add_argument("--step-seconds", type=int, default=60)
    parser.add_argument("--warmup-seconds", type=int, default=15)
    parser.add_argument("--profile", choices=["small", "large"], default="large", help="how much test data")
    parser.add_argument("--no-classify", action="store_true", help="leave out leaf classification")
    parser.add_argument("--threads", type=int, default=8, help="waitress threads (serve.py uses 8)")
    parser.add_argument("--connection-limit", type=int, default=500,
                        help="waitress's most open connections at once (serve.py uses 500)")
    parser.add_argument("--label", help="a name for this run, added to its results folder (e.g. before-fix)")
    parser.add_argument("--port", type=int, default=5099)
    parser.add_argument("--db-url", default=os.environ.get(
        "LOADTEST_DATABASE_URL", "mysql+pymysql://root:@localhost:3306/beanchilling_loadtest"))
    parser.add_argument("--backend-python", help="the backend venv's python (found automatically if in backend/)")
    parser.add_argument("--keep-db", action="store_true", help="leave the test database in place afterwards")
    parser.add_argument("--classifier-model", help="the classifier .pt file, if not at backend/app/ml_models/")
    parser.add_argument("--remote", help="load-test a test copy running elsewhere, e.g. https://x.trycloudflare.com")
    args = parser.parse_args()
    if args.remote:
        args.remote = args.remote.rstrip("/")
        if not args.remote.startswith(("http://", "https://")):
            sys.exit("--remote needs the full address, starting with https://")

    # The model file isn't in git; without it classification answers 503, which
    # would count as errors that have nothing to do with load
    model = Path(args.classifier_model or os.environ.get("COFFEE_CLASSIFIER_MODEL_PATH")
                 or BACKEND_DIR / "app" / "ml_models" / "coffee_classifier.pt").resolve()
    if not args.remote and not args.no_classify and not model.exists():
        print(f"No classifier model at {model}; leaf classification is left out (use --classifier-model).")
        args.no_classify = True

    if not args.db_url.rsplit("/", 1)[-1].split("?", 1)[0].endswith("_loadtest"):
        sys.exit("The database name in --db-url must end in _loadtest.")
    steps = args.steps or (FIND_LIMIT_STEPS if args.find_limit else CHECK_STEPS)
    backend_python = find_backend_python(args.backend_python)
    locust_cmd = find_locust()

    out = HERE / "results" / (datetime.now().strftime("%Y-%m-%d_%H%M%S") + (f"_{args.label}" if args.label else ""))
    out.mkdir(parents=True)
    env = {**os.environ, "DATABASE_URL": args.db_url, "PYTHONUNBUFFERED": "1"}
    if not args.no_classify:
        env["COFFEE_CLASSIFIER_MODEL_PATH"] = str(model)
    commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True,
                            cwd=HERE).stdout.strip() or "unknown"

    locust_env = {
        **env,
        "LOADTEST_ACCOUNTS": str(out / "accounts.json"),
        "LOADTEST_SUMMARY": str(out / "summary.json"),
        "LOADTEST_STEPS": steps,
        "LOADTEST_STEP_SECONDS": str(args.step_seconds),
        "LOADTEST_WARMUP_SECONDS": str(args.warmup_seconds),
        "LOADTEST_CLASSIFY": "0" if args.no_classify else "1",
        "LOADTEST_STOP_ON_FAIL": "1" if args.find_limit else "0",
        "LOADTEST_MAX_P95_MS": str(args.max_p95_ms),
        "LOADTEST_MAX_ERROR_PCT": str(args.max_error_pct),
    }

    def run_users(host: str) -> None:
        total = len(steps.split(",")) * args.step_seconds
        print(f"[3/4] Running {'find-limit' if args.find_limit else 'check'} with steps {steps} users, "
              f"{args.step_seconds} s each (up to {total // 60} min {total % 60} s)...")
        with open(out / "locust.log", "w", encoding="utf-8") as locust_log:
            subprocess.run(locust_cmd + [
                "-f", str(HERE / "locustfile.py"), "--headless", "--host", host,
                "--html", str(out / "report.html"), "--csv", str(out / "locust"), "--only-summary",
            ], env=locust_env, cwd=HERE, stdout=locust_log, stderr=subprocess.STDOUT)

    if args.remote:
        print(f"[1/4] Building the accounts file for the remote test copy ({args.profile})...")
        run([backend_python, str(HERE / "seed.py"), "--accounts-only", "--profile", args.profile,
             "--out", str(out / "accounts.json")], env, out / "seed.log", cwd=BACKEND_DIR)
        seeded = json.loads((out / "accounts.json").read_text(encoding="utf-8"))
        print(f"[2/4] Checking {args.remote} answers and holds the load-test data...")
        check_remote(args.remote, seeded)
        run_users(args.remote)
        print("[4/4] Done (the remote test copy is left running)")
    else:
        seeded = run_local(args, env, out, backend_python, run_users)

    summary_path = out / "summary.json"
    if not summary_path.exists():
        sys.exit(f"Locust wrote no summary; see {out / 'locust.log'}")
    summary = json.loads(summary_path.read_text(encoding="utf-8"))
    ok, message = verdict(summary, args)
    write_report(out, summary, seeded, args, ok, message, commit)
    print()
    print((out / "summary.md").read_text(encoding="utf-8"))
    print(f"Results: {out}")
    sys.exit(0 if ok else 1)


def run_local(args, env: dict, out: Path, backend_python: str, run_users) -> dict:
    """Seed a local *_loadtest database, start a local backend, run the users, clean up."""
    print(f"[1/4] Preparing the test database and data ({args.profile})...")
    run([backend_python, str(HERE / "seed.py"), "--reset", "--profile", args.profile,
         "--out", str(out / "accounts.json")], env, out / "seed.log", cwd=BACKEND_DIR)
    seeded = json.loads((out / "accounts.json").read_text(encoding="utf-8"))
    print("      " + ", ".join(f"{v} {k}" for k, v in seeded["counts"].items()))

    print(f"[2/4] Starting the backend on port {args.port} ({args.threads} threads, "
          f"{args.connection_limit} connections)...")
    server_log = open(out / "server.log", "w", encoding="utf-8")
    server = subprocess.Popen([backend_python, str(HERE / "server.py"), "--port", str(args.port),
                               "--threads", str(args.threads), "--connection-limit", str(args.connection_limit)],
                              env=env, cwd=BACKEND_DIR,
                              stdout=server_log, stderr=subprocess.STDOUT)
    try:
        wait_for_health(args.port, server)
        run_users(f"http://127.0.0.1:{args.port}")
    finally:
        server.terminate()
        try:
            server.wait(timeout=15)
        except subprocess.TimeoutExpired:
            server.kill()
        server_log.close()
        print("[4/4] Backend stopped" + ("" if args.keep_db else ", dropping the test database"))
        if not args.keep_db:
            subprocess.run([backend_python, str(HERE / "seed.py"), "--drop"], env=env, cwd=BACKEND_DIR,
                           capture_output=True)
    return seeded


if __name__ == "__main__":
    main()
