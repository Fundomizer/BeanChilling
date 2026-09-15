"""Shared `__table_args__` for every model, so every table lands on the same
engine/charset/collation as `BEANCHILLING.sql` instead of whatever the
server's default happens to be.

This matters more than it looks: this MySQL instance defaults new tables to
MyISAM, whose indexes cap out at 1000 bytes. A `VARCHAR(255) UNIQUE` column
under utf8mb4 (4 bytes/char) needs up to 1020 bytes for its index -- fine
under InnoDB's modern (MySQL 5.7.7+/8.0) default of DYNAMIC row format,
which allows up to 3072, but it errors out on MyISAM. Pinning `InnoDB`
explicitly (as the dump already does, table by table) avoids relying on
whatever engine the server happens to default to.
"""
MYSQL_TABLE_OPTIONS = {
    "mysql_engine": "InnoDB",
    "mysql_charset": "utf8mb4",
    "mysql_collate": "utf8mb4_0900_ai_ci",
}
