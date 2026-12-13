"""Programs and the moments in which they apply."""

from __future__ import annotations

from collections.abc import Iterator
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from typing import Any

from homeassistant.core import HomeAssistant, split_entity_id
from homeassistant.helpers.sun import get_astral_event_date
from homeassistant.util import dt as dt_util
import voluptuous as vol

from .const import BAND_DOMAINS, RUN_DOMAINS

# Days around today for which occurrences are computed: the past ones cover bands
# that cross midnight, the future ones a weekly program.
DAYS_BEFORE = 2
DAYS_AFTER = 8


def _check_item(item: dict[str, Any]) -> dict[str, Any]:
    """Check the values that depend on each other."""
    if item["mode"] == "time":
        if not 0 <= item["start"] < 1440:
            raise vol.Invalid("start must be a time of day in minutes")
    elif not -720 <= item["start"] <= 720:
        raise vol.Invalid("start must be an offset of at most 12 hours")
    if item["kind"] == "run":
        item["duration"] = 0
    elif not item["duration"]:
        raise vol.Invalid("a band needs a duration")
    return item


ITEM_SCHEMA = vol.All(
    vol.Schema(
        {
            vol.Required("kind"): vol.In(("band", "run")),
            vol.Required("mode"): vol.In(("time", "sunrise", "sunset")),
            vol.Required("start"): int,
            vol.Optional("duration", default=0): vol.All(
                int, vol.Range(min=0, max=1440)
            ),
            vol.Required("days"): vol.All([bool], vol.Length(min=7, max=7)),
        }
    ),
    _check_item,
)

PROGRAM_SCHEMA = vol.Schema(
    {
        vol.Optional("enabled", default=True): bool,
        vol.Optional("always_off", default=False): bool,
        vol.Optional("items", default=list): [ITEM_SCHEMA],
    }
)


def validate_program(entity_id: str, program: dict[str, Any]) -> dict[str, Any]:
    """Return the complete program of an entity, or raise vol.Invalid."""
    domain = split_entity_id(entity_id)[0]
    if domain in BAND_DOMAINS:
        kind = "band"
    elif domain in RUN_DOMAINS:
        kind = "run"
    else:
        raise vol.Invalid(f"{domain} entities cannot be scheduled")
    result = PROGRAM_SCHEMA(program)
    if any(item["kind"] != kind for item in result["items"]):
        raise vol.Invalid(f"{domain} entities only accept items of kind {kind}")
    return result


@dataclass(frozen=True)
class Occurrence:
    """One item on one day."""

    key: str
    start: datetime
    end: datetime


def _start_of(hass: HomeAssistant, item: dict[str, Any], day: date) -> datetime | None:
    """UTC start of an item on a local day."""
    if item["mode"] == "time":
        # A time skipped by the change to summer time moves forward by an hour,
        # a repeated one counts only the first time.
        local = datetime.combine(
            day,
            time(*divmod(item["start"], 60)),
            tzinfo=dt_util.get_default_time_zone(),
        )
        return dt_util.as_utc(local)
    event = get_astral_event_date(hass, item["mode"], day)
    # There is no sunrise or sunset on some days near the poles.
    return None if event is None else event + timedelta(minutes=item["start"])


def occurrences(
    hass: HomeAssistant, program: dict[str, Any] | None, now: datetime
) -> Iterator[Occurrence]:
    """Occurrences of an enabled program around now.

    The key does not depend on the clock time of sunrise or sunset, and changes
    when the item is edited. Durations are elapsed time, so a band lasts the
    same also on the days in which the clocks change.
    """
    if program is None or not program["enabled"]:
        return
    today = dt_util.as_local(now).date()
    for offset in range(-DAYS_BEFORE, DAYS_AFTER + 1):
        day = today + timedelta(days=offset)
        for item in program["items"]:
            if not item["days"][day.weekday()]:
                continue
            if (start := _start_of(hass, item, day)) is None:
                continue
            yield Occurrence(
                f"{item['mode']}:{item['start']}:{item['duration']}@{day}",
                start,
                start + timedelta(minutes=item["duration"]),
            )


def week_sun_times(hass: HomeAssistant, today: date) -> list[dict[str, int | None]]:
    """Local minutes of sunrise and sunset for the next seven days, Monday first."""
    week: list[dict[str, int | None]] = [{} for _ in range(7)]
    for ahead in range(7):
        day = today + timedelta(days=ahead)
        for event in ("sunrise", "sunset"):
            moment = get_astral_event_date(hass, event, day)
            local = None if moment is None else dt_util.as_local(moment)
            week[day.weekday()][event] = (
                None if local is None else local.hour * 60 + local.minute
            )
    return week
