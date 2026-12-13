"""Versioned D1 SQL migrations.

Migration files live in ``backend/migrations`` as ``NNNN_description.sql`` and
are the single schema source for both wrangler (``wrangler d1 migrations
apply``) and this runner. Applied names are recorded in ``d1_migrations``,
the table wrangler uses, so either tool sees the same history.

Migrations are explicit: the application never applies them on startup.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import re
import sqlite3

from app.db.d1 import D1Database, Statement

MIGRATIONS_DIR = Path(__file__).resolve().parents[2] / "migrations"
_NAME_PATTERN = re.compile(r"^\d{4}_[a-z0-9_]+\.sql$")

# Same definition wrangler creates, so wrangler and this runner interoperate.
_TRACKING_TABLE = Statement(
    "CREATE TABLE IF NOT EXISTS d1_migrations ("
    "id INTEGER PRIMARY KEY AUTOINCREMENT, "
    "name TEXT UNIQUE, "
    "applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)"
)


@dataclass(frozen=True)
class Migration:
    name: str
    statements: tuple[str, ...]


def split_sql(script: str) -> list[str]:
    """Split a SQL script into complete statements without comments.

    Uses SQLite's own completeness check, so semicolons inside string literals
    or trigger bodies are handled correctly.
    """

    statements: list[str] = []
    buffer = ""
    for line in script.splitlines(keepends=True):
        if not buffer and line.strip().startswith("--"):
            continue
        buffer += line
        if sqlite3.complete_statement(buffer):
            statement = _strip_comments(buffer).strip().rstrip(";").strip()
            if statement:
                statements.append(statement)
            buffer = ""
    if _strip_comments(buffer).strip():
        raise ValueError("SQL script ends with an incomplete statement")
    return statements


def _strip_comments(sql: str) -> str:
    return "\n".join(
        line for line in sql.splitlines() if not line.strip().startswith("--")
    )


def load_migrations(directory: Path = MIGRATIONS_DIR) -> list[Migration]:
    migrations: list[Migration] = []
    for path in sorted(directory.glob("*.sql")):
        if not _NAME_PATTERN.match(path.name):
            raise ValueError(f"Invalid migration file name: {path.name}")
        statements = split_sql(path.read_text(encoding="utf-8"))
        if not statements:
            raise ValueError(f"Migration has no statements: {path.name}")
        migrations.append(Migration(path.name, tuple(statements)))
    return migrations


async def applied_migrations(database: D1Database) -> set[str]:
    await database.execute(_TRACKING_TABLE.sql)
    rows = await database.fetch_all("SELECT name FROM d1_migrations")
    return {str(row["name"]) for row in rows}


async def apply_migrations(
    database: D1Database,
    directory: Path = MIGRATIONS_DIR,
) -> list[str]:
    """Apply pending migrations in order; returns the names applied."""

    done = await applied_migrations(database)
    applied: list[str] = []
    for migration in load_migrations(directory):
        if migration.name in done:
            continue
        await database.run_batch(
            [
                *(Statement(sql) for sql in migration.statements),
                Statement(
                    "INSERT INTO d1_migrations (name) VALUES (?)",
                    (migration.name,),
                ),
            ]
        )
        applied.append(migration.name)
    return applied
