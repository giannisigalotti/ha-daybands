"""Programs and the moments in which they apply."""

from __future__ import annotations

from collections.abc import Iterator
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from typing import Any

from homeassistant.core import HomeAssistant, split_entity_id
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.sun import get_astral_event_date
from homeassistant.util import dt as dt_util
import voluptuous as vol

from .const import BAND_DOMAINS, CONDITION_DOMAINS, RUN_DOMAINS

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
        item.pop("until", None)
        item.pop("action", None)
    elif "action" in item:
        # Only switched on, or only off: one moment, with no end.
        item["duration"] = 0
        item.pop("until", None)
    elif "until" in item:
        # It ends with the sun: there is no duration to keep.
        item["duration"] = 0
    elif not item["duration"]:
        raise vol.Invalid("a band needs a duration")
    return item


def _condition_entity(value: str) -> str:
    """Accept the entities that are either on or off."""
    entity_id = cv.entity_id(value)
    if split_entity_id(entity_id)[0] not in CONDITION_DOMAINS:
        raise vol.Invalid(f"{entity_id} cannot be used as a condition")
    return entity_id


CONDITION_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): _condition_entity,
        vol.Required("state"): vol.In(("on", "off")),
    }
)


# A band switches on and off again, unless it says to do only one of the two.
ACTION_SCHEMA = vol.In(("on", "off"))


# A band may end with the sun instead of lasting a given time.
UNTIL_SCHEMA = vol.Schema(
    {
        vol.Required("mode"): vol.In(("sunrise", "sunset")),
        vol.Optional("offset", default=0): vol.All(int, vol.Range(min=-720, max=720)),
    }
)


def _day(value: str) -> str:
    """Accept a date as YYYY-MM-DD."""
    try:
        return date.fromisoformat(value).isoformat()
    except (TypeError, ValueError) as err:
        raise vol.Invalid("not a date") from err


# A one-off event: like an item, on a date instead of days of the week.
EVENT_SCHEMA = vol.All(
    vol.Schema(
        {
            vol.Required("entity_id"): cv.entity_id,
            vol.Required("date"): _day,
            vol.Required("mode"): vol.In(("time", "sunrise", "sunset")),
            vol.Required("start"): int,
            vol.Optional("duration", default=0): vol.All(
                int, vol.Range(min=0, max=1440)
            ),
            vol.Optional("until"): UNTIL_SCHEMA,
            vol.Optional("action"): ACTION_SCHEMA,
            vol.Optional("only_if"): CONDITION_SCHEMA,
            vol.Optional("note", default=""): vol.All(str, vol.Length(max=60)),
        }
    )
)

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
            vol.Optional("until"): UNTIL_SCHEMA,
            vol.Optional("action"): ACTION_SCHEMA,
            # The item applies only if, when it starts, this is true.
            vol.Optional("only_if"): CONDITION_SCHEMA,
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
    if any(
        item.get("only_if", {}).get("entity_id") == entity_id
        for item in result["items"]
    ):
        raise vol.Invalid("an entity cannot be its own condition")
    return result


def validate_event(data: dict[str, Any]) -> dict[str, Any]:
    """Return a complete one-off event, or raise vol.Invalid."""
    event = EVENT_SCHEMA(data)
    entity_id = event["entity_id"]
    domain = split_entity_id(entity_id)[0]
    if domain not in BAND_DOMAINS + RUN_DOMAINS:
        raise vol.Invalid(f"{domain} entities cannot be scheduled")
    event["kind"] = "run" if domain in RUN_DOMAINS else "band"
    _check_item(event)
    if event.get("only_if", {}).get("entity_id") == entity_id:
        raise vol.Invalid("an entity cannot be its own condition")
    return event


@dataclass(frozen=True)
class Occurrence:
    """One item on one day."""

    key: str
    start: datetime
    end: datetime
    only_if: dict[str, str] | None = None
    # Of a one-off event.
    event_id: str | None = None
    # "on" or "off" for what only switches, and so ends when it starts.
    action: str | None = None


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


def _end_of(
    hass: HomeAssistant, item: dict[str, Any], day: date, start: datetime
) -> datetime | None:
    """UTC end of an item that starts on a local day, or None if it cannot.

    Until sunrise is the first one after the start, whatever the day. Until
    sunset is that of the same day: if it has passed, the item does not apply,
    or a band from the evening would last until the next one.
    """
    if not (until := item.get("until")):
        return start + timedelta(minutes=item["duration"])
    for ahead in range(2 if until["mode"] == "sunrise" else 1):
        event = get_astral_event_date(hass, until["mode"], day + timedelta(days=ahead))
        if event and (end := event + timedelta(minutes=until["offset"])) > start:
            return end
    return None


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
    yield from occurrences_between(
        hass,
        program,
        today - timedelta(days=DAYS_BEFORE),
        today + timedelta(days=DAYS_AFTER),
    )


def _occurrence(
    hass: HomeAssistant,
    item: dict[str, Any],
    day: date,
    event_id: str | None = None,
) -> Occurrence | None:
    if (start := _start_of(hass, item, day)) is None:
        return None
    if (end := _end_of(hass, item, day, start)) is None:
        return None
    key = f"{item['mode']}:{item['start']}:{item['duration']}"
    if until := item.get("until"):
        key += f":until={until['mode']}{until['offset']}"
    if action := item.get("action"):
        key += f":{action}"
    if event_id:
        key = f"once:{event_id}:{key}"
    # A different condition makes a different item: it is checked anew.
    if only_if := item.get("only_if"):
        key += f":{only_if['entity_id']}={only_if['state']}"
    return Occurrence(f"{key}@{day}", start, end, only_if, event_id, action)


def occurrences_between(
    hass: HomeAssistant, program: dict[str, Any], first: date, last: date
) -> Iterator[Occurrence]:
    """Weekly occurrences from a day to another, also of a suspended program."""
    for offset in range((last - first).days + 1):
        day = first + timedelta(days=offset)
        for item in program["items"]:
            if item["days"][day.weekday()] and (
                occurrence := _occurrence(hass, item, day)
            ):
                yield occurrence


def items_without(
    hass: HomeAssistant, program: dict[str, Any], key: str
) -> list[dict[str, Any]] | None:
    """Items of a weekly program without the one an occurrence comes from.

    None if no item gives an occurrence with this key.
    """
    try:
        day = date.fromisoformat(key.rpartition("@")[2])
    except ValueError:
        return None
    kept = [
        item
        for item in program["items"]
        if not (
            item["days"][day.weekday()]
            and (occurrence := _occurrence(hass, item, day))
            and occurrence.key == key
        )
    ]
    return None if len(kept) == len(program["items"]) else kept


def event_occurrence(
    hass: HomeAssistant, event_id: str, event: dict[str, Any]
) -> Occurrence | None:
    """Occurrence of a one-off event."""
    return _occurrence(hass, event, date.fromisoformat(event["date"]), event_id)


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
