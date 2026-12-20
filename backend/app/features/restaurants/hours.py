"""Customer-facing opening-hours text built from a restaurant's ordering hours.

Ordering hours (`restaurant_ordering.hours_json`, set by an admin in the CMS)
decide pickup times, so customers see the same hours. The free text imported
from the restaurants CSV is only a fallback for restaurants without them.
"""

from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime, timezone
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

_DAY_NAMES = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")


def format_ordering_hours(
    hours: Sequence[Any], timezone_name: str, *, now: datetime | None = None
) -> str:
    """`10:30 AM - 11:00 PM EST`, or per day group when days differ.

    Returns an empty string when there are no usable periods.
    """

    by_day: dict[int, tuple[str, str]] = {}
    for period in hours:
        if not isinstance(period, dict):
            continue
        day, opens, closes = period.get("day"), period.get("open"), period.get("close")
        if isinstance(day, int) and 0 <= day <= 6 and isinstance(opens, str) and isinstance(closes, str):
            by_day.setdefault(day, (opens, closes))
    if not by_day:
        return ""

    suffix = _zone_abbreviation(timezone_name, now)
    distinct = set(by_day.values())
    if len(distinct) == 1 and len(by_day) == 7:
        text = _span(*next(iter(distinct)))
    else:
        text = ", ".join(
            f"{_day_range(days)} {_span(*span)}" for days, span in _groups(by_day)
        )
    return f"{text} {suffix}".strip()


def _groups(by_day: dict[int, tuple[str, str]]) -> list[tuple[list[int], tuple[str, str]]]:
    """Consecutive days with the same hours, in week order."""

    groups: list[tuple[list[int], tuple[str, str]]] = []
    for day in sorted(by_day):
        span = by_day[day]
        if groups and groups[-1][1] == span and groups[-1][0][-1] == day - 1:
            groups[-1][0].append(day)
        else:
            groups.append(([day], span))
    return groups


def _day_range(days: list[int]) -> str:
    if len(days) == 1:
        return _DAY_NAMES[days[0]]
    return f"{_DAY_NAMES[days[0]]}–{_DAY_NAMES[days[-1]]}"


def _span(opens: str, closes: str) -> str:
    return f"{_clock(opens)} - {_clock(closes)}"


def _clock(value: str) -> str:
    """`23:00` → `11:00 PM`; anything unexpected is shown as stored."""

    try:
        hour_text, minute_text = value.split(":")
        hour, minute = int(hour_text), int(minute_text)
    except ValueError:
        return value
    if not (0 <= hour <= 24 and 0 <= minute <= 59):
        return value
    hour %= 24
    return f"{hour % 12 or 12}:{minute:02d} {'AM' if hour < 12 else 'PM'}"


def _zone_abbreviation(timezone_name: str, now: datetime | None) -> str:
    try:
        zone = ZoneInfo(timezone_name)
    except (ZoneInfoNotFoundError, ValueError):
        return ""
    name = (now or datetime.now(timezone.utc)).astimezone(zone).tzname() or ""
    # Zones without an abbreviation report an offset such as "+03"; skip it.
    return name if name.isalpha() else ""
