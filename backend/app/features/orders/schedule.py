"""Pickup times from opening hours. Pure functions, in restaurant local time."""

from __future__ import annotations

from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from app.features.orders.models import OpeningHours, PickupTimes

SLOT_MINUTES = 15


def pickup_times(
    hours: list[OpeningHours], zone: ZoneInfo, prep_minutes: int, now: datetime
) -> PickupTimes:
    """Times for the current opening period, or the next one starting today."""

    prep = timedelta(minutes=prep_minutes)
    today = now.astimezone(zone).date()
    # Yesterday's period may run past midnight.
    for date in (today - timedelta(days=1), today):
        periods = sorted(
            (period for period in hours if period.day == date.weekday()),
            key=lambda period: period.open,
        )
        for period in periods:
            opens, closes = time.fromisoformat(period.open), time.fromisoformat(
                period.close
            )
            start = datetime.combine(date, opens, zone).astimezone(timezone.utc)
            end_date = date if closes > opens else date + timedelta(days=1)
            end = datetime.combine(end_date, closes, zone).astimezone(timezone.utc)
            earliest = max(now, start) + prep
            if earliest > end:
                continue
            return PickupTimes(
                asap=earliest.astimezone(zone) if start <= now else None,
                slots=[slot.astimezone(zone) for slot in _slots(earliest, end)],
            )
    return PickupTimes(asap=None, slots=[])


def _slots(earliest: datetime, end: datetime) -> list[datetime]:
    step = SLOT_MINUTES * 60
    first = -(-int(earliest.timestamp()) // step) * step
    return [
        datetime.fromtimestamp(moment, timezone.utc)
        for moment in range(first, int(end.timestamp()) + 1, step)
    ]
