"""Database backups for the admin panel (paper Table 8: "As a System
Administrator, I should be able to perform backups").

A backup is every row of every table, written as gzipped JSON into the backup
folder (BACKUP_DIR, default backend/instance/backups). JSON rather than a
mysqldump file so it works on any database the app runs on (MySQL in use,
SQLite in the tests) and needs no extra tool on the server. Tree photos live
in Dropbox and are not part of the file.

Restoring is left to a person on the server on purpose: putting a whole
database back from a web page is easy to do by mistake and can't be undone.
"""
import gzip
import json
import os
import re
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from pathlib import Path

from flask import current_app

from app.extensions import db

# beanchilling-backup-20261109T153000Z.json.gz
_NAME = re.compile(r"^beanchilling-backup-\d{8}T\d{6}Z(-\d+)?\.json\.gz$")


def backup_dir() -> Path:
    configured = current_app.config.get("BACKUP_DIR")
    folder = Path(configured) if configured else Path(current_app.instance_path) / "backups"
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def _plain(value):
    # MySQL TIME columns come back as timedelta, SQLite's as time
    if isinstance(value, (datetime, date, time)):
        return value.isoformat()
    if isinstance(value, timedelta):
        return str(value)  # "16:46:54", same as the database shows it
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, bytes):
        return value.hex()
    return value


def create_backup(created_by: str | None = None) -> dict:
    """Writes a new backup file and returns its listing entry."""
    now = datetime.now(timezone.utc)
    folder = backup_dir()
    stem = f"beanchilling-backup-{now:%Y%m%dT%H%M%SZ}"
    path, n = folder / f"{stem}.json.gz", 1
    while path.exists():  # two backups in the same second
        path, n = folder / f"{stem}-{n}.json.gz", n + 1

    tables, counts = {}, {}
    for table in db.metadata.sorted_tables:
        rows = db.session.execute(table.select()).mappings().all()
        tables[table.name] = [{key: _plain(value) for key, value in row.items()} for row in rows]
        counts[table.name] = len(rows)

    payload = {
        "format": "beanchilling-backup/1",
        "created_at": now.isoformat(),
        "created_by": created_by,
        "row_counts": counts,
        "tables": tables,
    }
    tmp = path.with_suffix(".tmp")
    with gzip.open(tmp, "wt", encoding="utf-8") as out:
        json.dump(payload, out)
    os.replace(tmp, path)  # never leaves a half-written backup in the list
    return _entry(path)


def _entry(path: Path) -> dict:
    stat = path.stat()
    return {
        "name": path.name,
        "created_at": datetime.fromtimestamp(stat.st_mtime, timezone.utc).isoformat(),
        "size_bytes": stat.st_size,
    }


def list_backups() -> list[dict]:
    """Newest first."""
    files = [p for p in backup_dir().iterdir() if p.is_file() and _NAME.match(p.name)]
    return [_entry(p) for p in sorted(files, key=lambda p: p.stat().st_mtime, reverse=True)]


def backup_path(name: str) -> Path | None:
    """The file for a listed backup name, or None. Only names this service
    makes are accepted, so a request can't reach any other file."""
    if not _NAME.match(name):
        return None
    path = backup_dir() / name
    return path if path.is_file() else None
