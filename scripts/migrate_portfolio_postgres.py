"""Copy the local Flask portfolio database into the portfolio_cms PostgreSQL schema."""
import argparse
import os
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
TABLES = {
    "projects": ("id", "title", "subtitle", "category", "description", "live_url", "tech_stack", "image_url", "sort_order", "created_at"),
    "skills": ("id", "name", "category", "icon_svg", "sort_order"),
    "blogs": ("id", "title", "category", "read_time", "date_str", "image_url", "content", "created_at"),
    "profile": ("id", "full_name", "title", "bio_short", "bio_long", "email", "phone", "location", "status_text"),
    "contacts": ("id", "name", "email", "phone", "message", "created_at", "is_read", "ip_address"),
    "analytics": ("id", "event_type", "target_name", "timestamp", "ip_address", "user_agent"),
}


def main():
    load_dotenv(ROOT / ".env")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", default=str(ROOT / "portfolio.db"))
    parser.add_argument("--include-private", action="store_true", help="Include contact messages and visitor analytics")
    parser.add_argument("--preview", action="store_true", help="Show source row counts without connecting to PostgreSQL")
    args = parser.parse_args()
    source_path = Path(args.source).resolve()
    if not source_path.is_file():
        parser.error("SQLite source file does not exist")
    tables = list(TABLES) if args.include_private else list(TABLES)[:4]
    with sqlite3.connect(source_path.as_uri() + "?mode=ro", uri=True) as source:
        source.execute("BEGIN")
        data = {}
        for table in tables:
            columns = TABLES[table]
            data[table] = source.execute(f"SELECT {', '.join(columns)} FROM {table}").fetchall()
            print(f"{table}: {len(data[table])} rows")
    if args.preview:
        return
    url = os.environ.get("DATABASE_URL", "")
    if not url.startswith(("postgresql://", "postgres://")):
        parser.error("Set DATABASE_URL to a PostgreSQL connection string")

    import psycopg
    from psycopg import sql
    from app import init_db

    with psycopg.connect(url) as conn:
        conn.execute("CREATE SCHEMA IF NOT EXISTS portfolio_cms")
    init_db(seed=False)
    with psycopg.connect(url) as conn:
        conn.execute("SET search_path TO portfolio_cms")
        for table in tables:
            count = conn.execute(sql.SQL("SELECT count(*) FROM {}").format(sql.Identifier(table))).fetchone()[0]
            if count:
                raise SystemExit(f"Import stopped. Destination table {table} already contains rows.")
        for table in tables:
            columns = TABLES[table]
            rows = [
                tuple(datetime.fromisoformat(value) if value is not None and column in ("created_at", "timestamp") else value
                      for column, value in zip(columns, row))
                for row in data[table]
            ]
            if not rows:
                continue
            query = sql.SQL("INSERT INTO {} ({}) VALUES ({})").format(
                sql.Identifier(table), sql.SQL(", ").join(map(sql.Identifier, columns)),
                sql.SQL(", ").join(sql.Placeholder() for _ in columns))
            with conn.cursor() as cursor:
                cursor.executemany(query, rows)
            conn.execute("SELECT setval(pg_get_serial_sequence(%s, 'id'), %s, true)",
                         (f"portfolio_cms.{table}", max(row[0] for row in rows)))
    print("Import complete.")


if __name__ == "__main__":
    main()
