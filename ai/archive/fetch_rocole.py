"""One-off helper: downloads the full RoCoLe (robusta) dataset from Mendeley
into raw_robusta/, using the metadata already fetched into rocole_meta.json.
Not part of the reusable pipeline -- prepare_data.py is what the team re-runs.
"""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.request import urlopen, Request

HERE = Path(__file__).resolve().parent.parent
META_PATH = HERE / "rocole_meta.json"
OUT_DIR = HERE / "raw_robusta"


def download_one(filename: str, url: str) -> str:
    dest = OUT_DIR / filename
    if dest.exists() and dest.stat().st_size > 0:
        return f"skip {filename}"
    req = Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urlopen(req, timeout=60) as resp, open(dest, "wb") as out:
        out.write(resp.read())
    return f"ok {filename}"


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    meta = json.loads(META_PATH.read_text(encoding="utf-8"))
    files = meta["files"]

    tasks = []
    for f in files:
        name = f["filename"]
        url = f["content_details"]["download_url"]
        tasks.append((name, url))

    print(f"downloading {len(tasks)} files into {OUT_DIR}")
    done = 0
    with ThreadPoolExecutor(max_workers=16) as pool:
        futures = {pool.submit(download_one, name, url): name for name, url in tasks}
        for fut in as_completed(futures):
            name = futures[fut]
            try:
                fut.result()
            except Exception as e:
                print(f"FAILED {name}: {e}", file=sys.stderr)
            done += 1
            if done % 100 == 0:
                print(f"{done}/{len(tasks)}")
    print("done")


if __name__ == "__main__":
    main()
