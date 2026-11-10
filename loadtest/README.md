# Load test

Measures how many people can use BeanChilling at the same time before the
backend gets too slow or starts failing. One command sets everything up, runs
the test, cleans up and reports PASS/FAIL.

## What it does

1. Creates a separate MySQL database, `beanchilling_loadtest`, and runs the migrations on it.
2. Fills it with test data. The default `large` profile has 200 farm owners (simulated users share them when there are more),
   200 farms, 20,000 trees, 5,000 harvests and an admin account.
3. Starts a copy of the backend on that database, the same way `serve.py` does
   (waitress, 8 threads, up to 500 connections), on port 5099.
4. Runs simulated users in steps (for example 10, then 25, then 50 at once).
   Each user waits 1-5 s between actions, like a person reading the screen:
   - **Farm owners** (60% of users): sign in, Home, farms, trees, map outline,
     harvests, activity, add a tree, log a harvest, Excel export, leaf classification.
   - **Guests** (30%): browse and filter farms, open farm pages, scan a tree's QR.
   - **Admins** (10%): dashboard, users, farms, farm details, activity logs.
5. Stops the backend, drops the test database and writes the report.

The real database is never touched: the scripts refuse any database whose name
doesn't end in `_loadtest`. Photo uploads are left out because they go
straight from the phone to Dropbox, not through our server.

## Setup (once)

Needs MySQL running (WAMP on the laptop) and the backend's own virtual environment.

```
cd loadtest
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
```

## Run

```
.venv\Scripts\python run_loadtest.py                  # check: do 50 users at once meet the targets?
.venv\Scripts\python run_loadtest.py --find-limit     # find the limit: add users until the targets fail
```

- **Check** runs 10, 25, 50 and 100 users for 60 s each (about 4 minutes). It
  passes if every step up to `--target-users` (default 50) meets the targets.
  It exits 0 on pass and 1 on fail, so a script or CI job can use it.
- **Find the limit** goes 10, 25, 50, 75, 100, 150, 200, 300, 400, 500 users and
  stops right after the first step that misses the targets. The answer is the
  last step that passed: "the backend handles about N users at once".

The default targets are: the slowest 5% of requests (p95) take under 1 second,
and under 1% of requests fail. These are placeholders until the team agrees on
its own.

Useful options:

| Option | What it does |
|---|---|
| `--target-users 30` | the number of users that must pass in check mode |
| `--max-p95-ms 2000 --max-error-pct 2` | different targets |
| `--steps 10,20,30` | your own steps |
| `--step-seconds 120` | longer steps (steadier numbers) |
| `--profile small` | about as much data as the live server has now |
| `--threads 16` | try other waitress thread counts (serve.py uses 8) |
| `--connection-limit 1000` | try other connection limits (serve.py uses 500; waitress's own default is 100) |
| `--label before-fix` | add a name to the results folder, to keep runs apart when comparing |
| `--no-classify` | leave out leaf classification (the heaviest request) |
| `--classifier-model path\to\coffee_classifier.pt` | when the model isn't in `backend/app/ml_models/` |
| `--backend-python path\to\python.exe` | when the backend venv isn't in `backend/` |
| `--db-url mysql+pymysql://user:pass@host:3306/x_loadtest` | another MySQL server |
| `--keep-db` | leave the test database in place to look at afterwards |

## Testing the real deployment (home server, through the tunnel)

The normal run measures the backend on whatever computer runs the test. To
measure what real users get (the internet, the Cloudflare tunnel and the home
server's own hardware), run a separate test copy on the home server and send
the simulated users to it from another computer. The live backend, its
database and its tunnel are not touched.

On the home server:

```
cd <a checkout of this branch>\backend
set DATABASE_URL=mysql+pymysql://<user>:<password>@localhost:3306/beanchilling_loadtest
..\..\path\to\backend\.venv\Scripts\python ..\loadtest\seed.py --reset --profile small --out ..\loadtest\results\accounts.json
set COFFEE_CLASSIFIER_MODEL_PATH=<the live backend's app\ml_models\coffee_classifier.pt>
..\..\path\to\backend\.venv\Scripts\python ..\loadtest\server.py --port 5099
cloudflared tunnel --url http://localhost:5099      (in another window; gives a new trycloudflare address)
```

Don't publish that address to the Gist; it's only for the test.

On the computer running the test (not the home server):

```
.venv\Scripts\python run_loadtest.py --find-limit --profile small --remote https://<that address>.trycloudflare.com
```

Use the same `--profile` on both sides. The runner checks the test copy holds
exactly the load-test farms before starting, so it refuses the live server.
Afterwards, on the home server: stop server.py and the tunnel, then
`seed.py --drop` with the same DATABASE_URL.

## Results

Each run gets its own folder in `results/` (not committed):

- `summary.md`: the verdict, a table per step and the slowest endpoints.
- `report.html`: Locust's charts (response times and users over time). Use these for the paper.
- `locust_stats.csv`, `locust_failures.csv`: raw numbers and every failed request.
- `server.log`, `seed.log`, `locust.log`: logs, if something went wrong.

## Reading the numbers honestly

- The simulated users run on the same computer as the backend and share its
  CPU, so results are a little pessimistic. Running it on the home server
  measures that machine itself.
- This tests the backend and database, not the Cloudflare tunnel. The free
  quick tunnel has its own limits and would hide the app's real limit.
- A real phone also waits on its mobile network. These numbers are the
  server's side only.
