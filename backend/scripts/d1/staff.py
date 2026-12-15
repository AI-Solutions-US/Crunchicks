"""Create or reset a CMS staff account.

Usage (from backend/):

    python -m scripts.d1.staff owner@example.com --name "Owner" --role admin
        Write the account to the configured database (CRUNCHICKS_D1_MODE).

    python -m scripts.d1.staff owner@example.com --name "Owner" --role admin --print-sql
        Print one SQL statement instead. Run it in the Cloudflare dashboard
        (Storage & databases > D1 > your database > Console) or with wrangler.

A random password is generated and shown once. Running this again for the same
email sets a new password, name, and role, reactivates the account, and (except
with --print-sql) signs it out everywhere.
"""

from __future__ import annotations

import argparse
import asyncio
from datetime import datetime, timezone
import getpass
import secrets
import sys
import uuid

from app.core.config import Settings
from app.db.d1 import D1Database, Statement
from app.features.staff.passwords import MAX_LENGTH, MIN_LENGTH, hash_password
from scripts.d1.sql import render_statement


async def build_upsert(
    email: str, name: str, role: str, password: str
) -> Statement:
    now = datetime.now(timezone.utc).isoformat()
    return Statement(
        "INSERT INTO staff_users (id, email, display_name, role, status, "
        "password_hash, created_at, updated_at) "
        "VALUES (?, ?, ?, ?, 'active', ?, ?, ?) "
        "ON CONFLICT (email) DO UPDATE SET display_name = excluded.display_name, "
        "role = excluded.role, status = 'active', "
        "password_hash = excluded.password_hash, updated_at = excluded.updated_at",
        (
            uuid.uuid4().hex,
            email.strip().lower(),
            name.strip(),
            role,
            await hash_password(password),
            now,
            now,
        ),
    )


async def save(database: D1Database, email: str, statement: Statement) -> None:
    await database.run_batch(
        [
            statement,
            Statement(
                "DELETE FROM staff_sessions WHERE user_id = "
                "(SELECT id FROM staff_users WHERE email = ?)",
                (email.strip().lower(),),
            ),
        ]
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Create or reset a CMS account.")
    parser.add_argument("email")
    parser.add_argument("--name", required=True, help="Name shown in the CMS.")
    parser.add_argument("--role", choices=("admin", "editor"), default="editor")
    parser.add_argument(
        "--prompt-password",
        action="store_true",
        help=f"Choose the password ({MIN_LENGTH}+ characters) instead.",
    )
    parser.add_argument("--print-sql", action="store_true")
    args = parser.parse_args()

    if "@" not in args.email or not args.name.strip():
        parser.error("a valid email and a name are required")
    if args.prompt_password:
        password = getpass.getpass("Password: ")
        if not MIN_LENGTH <= len(password) <= MAX_LENGTH:
            parser.error(f"use {MIN_LENGTH} to {MAX_LENGTH} characters")
        if password != getpass.getpass("Repeat password: "):
            parser.error("the passwords do not match")
    else:
        password = secrets.token_urlsafe(18)

    async def run() -> None:
        statement = await build_upsert(args.email, args.name, args.role, password)
        if args.print_sql:
            print(render_statement(statement))
            return
        database = D1Database.from_settings(Settings())
        await database.connect()
        try:
            await save(database, args.email, statement)
        finally:
            await database.close()
        print(f"Saved {args.email} ({args.role}) to {database.mode} D1", file=sys.stderr)

    asyncio.run(run())
    if not args.prompt_password:
        print(f"Password (shown once): {password}", file=sys.stderr)


if __name__ == "__main__":
    main()
