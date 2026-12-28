"""Copy portfolio rows into an empty PostgreSQL database after Prisma creates tables."""

import argparse
import os
import sqlite3
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv


TABLES = {
    "projects": ("id", "title", "subtitle", "category", "description", "live_url", "tech_stack", "image_url", "sort_order", "created_at"),
    "skills": ("id", "name", "category", "icon_svg", "sort_order"),
    "blogs": ("id", "title", "category", "read_time", "date_str", "image_url", "content", "created_at"),
    "profile": ("id", "full_name", "title", "bio_short", "bio_long", "email", "phone", "location", "status_text"),
    "contacts": ("id", "name", "email", "phone", "message", "created_at", "is_read", "ip_address"),
    "analytics": ("id", "event_type", "target_name", "timestamp", "ip_address", "user_agent"),
}


def main():
    load_dotenv()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", default=os.environ.get("DATABASE_PATH", "portfolio.db"))
    parser.add_argument("--include-private", action="store_true", help="Also copy contact messages and visitor analytics")
    args = parser.parse_args()
    url = os.environ.get("DIRECT_DATABASE_URL") or os.environ.get("DATABASE_URL", "")
    if not url.startswith(("postgresql://", "postgres://")):
        parser.error("Set DATABASE_URL or DIRECT_DATABASE_URL to a direct PostgreSQL connection string")
    source_path = Path(args.source).resolve()
    if not source_path.is_file():
        parser.error("SQLite source file does not exist")

    try:
        import psycopg
        from psycopg import sql
    except ImportError:
        parser.error("Install dependencies with pip install -r prisma/requirements.txt")

    tables = list(TABLES) if args.include_private else list(TABLES)[:4]
    counts = {}
    with sqlite3.connect(source_path.as_uri() + "?mode=ro", uri=True) as source:
        source.execute("BEGIN")
        with psycopg.connect(url) as target:
            with target.cursor() as cursor:
                for table in tables:
                    cursor.execute(sql.SQL("SELECT COUNT(*) FROM {}").format(sql.Identifier(table)))
                    if cursor.fetchone()[0]:
                        raise SystemExit(f"Import stopped: target table {table} is not empty. No rows were copied.")
                for table in tables:
                    columns = TABLES[table]
                    names = ", ".join(columns)
                    rows = source.execute(f"SELECT {names} FROM {table}").fetchall()
                    converted = [tuple(datetime.fromisoformat(value) if value is not None and column in ("created_at", "timestamp") else value for column, value in zip(columns, row)) for row in rows]
                    if converted:
                        statement = sql.SQL("INSERT INTO {} ({}) VALUES ({})").format(
                            sql.Identifier(table), sql.SQL(", ").join(map(sql.Identifier, columns)),
                            sql.SQL(", ").join(sql.Placeholder() for _ in columns),
                        )
                        cursor.executemany(statement, converted)
                        cursor.execute("SELECT setval(pg_get_serial_sequence(%s, 'id'), %s, true)", (table, max(row[0] for row in converted)))
                    counts[table] = len(converted)
    for table, count in counts.items():
        print(f"{table}: {count} rows copied")


if __name__ == "__main__":
    main()
