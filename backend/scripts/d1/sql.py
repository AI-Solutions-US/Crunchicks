"""Render parameterized statements as literal SQL for wrangler or the console."""

from __future__ import annotations

from app.db.d1 import SqlValue, Statement


def _literal(value: SqlValue) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "1" if value else "0"
    if isinstance(value, (int, float)):
        return repr(value)
    return "'" + str(value).replace("'", "''") + "'"


def render_statement(statement: Statement) -> str:
    parts = statement.sql.split("?")
    if len(parts) - 1 != len(statement.params):
        raise ValueError("Placeholder count does not match parameters")
    return (
        parts[0]
        + "".join(
            _literal(value) + part
            for value, part in zip(statement.params, parts[1:])
        )
        + ";"
    )
