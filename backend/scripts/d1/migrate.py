"""Apply pending D1 migrations to the configured database.

Usage (from backend/):

    python -m scripts.d1.migrate            # apply pending migrations
    python -m scripts.d1.migrate --status   # list applied/pending

Targets CRUNCHICKS_D1_MODE: the local SQLite file, or remote D1 over the HTTP
API. For remote D1 the wrangler equivalent is preferred because it applies each
file atomically:

    npx wrangler d1 migrations apply crunchicks_binding --remote
"""

from __future__ import annotations

import argparse
import asyncio

from app.core.config import Settings
from app.db.d1 import D1Database
from app.db.migrations import apply_migrations, applied_migrations, load_migrations


async def run(*, status_only: bool) -> None:
    settings = Settings()
    database = D1Database.from_settings(settings)
    await database.connect()
    try:
        target = (
            str(settings.d1_local_path)
            if database.mode == "local"
            else f"remote D1 {settings.d1_database_id}"
        )
        if status_only:
            done = await applied_migrations(database)
            for migration in load_migrations():
                state = "applied" if migration.name in done else "pending"
                print(f"{state:8} {migration.name}")
            return
        applied = await apply_migrations(database)
        if applied:
            print(f"Applied to {target}: {', '.join(applied)}")
        else:
            print(f"No pending migrations for {target}")
    finally:
        await database.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--status",
        action="store_true",
        help="List applied and pending migrations without applying them.",
    )
    args = parser.parse_args()
    asyncio.run(run(status_only=args.status))


if __name__ == "__main__":
    main()
