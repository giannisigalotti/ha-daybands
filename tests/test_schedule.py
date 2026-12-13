"""Validation of the programs."""

from datetime import date, datetime, timedelta

from homeassistant.core import HomeAssistant
from homeassistant.helpers.sun import get_astral_event_date
from homeassistant.util import dt as dt_util
import pytest
import voluptuous as vol

from custom_components.daybands.schedule import (
    Occurrence,
    event_occurrence,
    validate_program,
)

from .conftest import band, run


def test_defaults() -> None:
    assert validate_program("light.a", {}) == {
        "enabled": True,
        "always_off": False,
        "items": [],
    }


@pytest.mark.parametrize(
    ("entity_id", "item"),
    [
        ("climate.a", band("09:00", 10)),
        ("script.a", band("09:00", 10)),
        ("light.a", run("09:00")),
        ("light.a", band("09:00", 0)),
        ("light.a", band("09:00", 1441)),
        ("light.a", band("24:00", 10)),
        ("light.a", {**band("09:00", 10), "days": [True]}),
        ("light.a", {**band("09:00", 10), "mode": "sunset", "start": 721}),
    ],
)
def test_refused(entity_id: str, item: dict) -> None:
    with pytest.raises(vol.Invalid):
        validate_program(entity_id, {"items": [item]})


@pytest.mark.parametrize(
    "only_if",
    [
        {"entity_id": "sensor.rain", "state": "on"},
        {"entity_id": "binary_sensor.rain", "state": "raining"},
        {"entity_id": "switch.lamp", "state": "on"},
    ],
)
def test_bad_condition(only_if: dict) -> None:
    with pytest.raises(vol.Invalid):
        validate_program(
            "switch.lamp", {"items": [{**band("09:00", 10), "only_if": only_if}]}
        )


def until(mode: str, offset: int = 0) -> dict:
    return {**band("09:00", 0), "until": {"mode": mode, "offset": offset}}


def test_until_replaces_the_duration() -> None:
    item = {**until("sunset", -30), "duration": 10}
    (saved,) = validate_program("light.a", {"items": [item]})["items"]
    assert saved["duration"] == 0
    assert saved["until"] == {"mode": "sunset", "offset": -30}


def test_a_run_does_not_end() -> None:
    item = {**run("09:00"), "until": {"mode": "sunset"}}
    (saved,) = validate_program("script.a", {"items": [item]})["items"]
    assert "until" not in saved


@pytest.mark.parametrize(
    "end", [{"mode": "time"}, {"mode": "sunset", "offset": 721}, {"offset": 0}]
)
def test_bad_until(end: dict) -> None:
    with pytest.raises(vol.Invalid):
        validate_program("light.a", {"items": [{**band("09:00", 0), "until": end}]})


def _local(hass: HomeAssistant, at: str) -> datetime:
    zone = dt_util.get_default_time_zone()
    return datetime.fromisoformat(at).replace(tzinfo=zone)


def _sun(hass: HomeAssistant, event: str, day: str) -> datetime:
    return get_astral_event_date(hass, event, date.fromisoformat(day))


async def test_end_with_the_sun(hass: HomeAssistant) -> None:
    await hass.config.async_set_time_zone("Europe/Rome")
    hass.config.latitude, hass.config.longitude = 45.7, 11.9
    today = date(2026, 12, 13)

    def on_that_day(item: dict) -> Occurrence | None:
        event = {**item, "date": today.isoformat()}
        return event_occurrence(hass, "x", event)

    # Until sunrise is the next morning.
    night = on_that_day({**until("sunrise", 15), "start": 22 * 60})
    assert night.start == _local(hass, "2026-12-13 22:00")
    assert night.end == _sun(hass, "sunrise", "2026-12-14") + timedelta(minutes=15)
    assert ":until=sunrise15@2026-12-13" in night.key
    # But this morning's, if it has not passed yet.
    early = on_that_day({**until("sunrise"), "start": 5 * 60})
    assert early.end == _sun(hass, "sunrise", "2026-12-13")
    # Until sunset is the same day's, or nothing.
    day = on_that_day(until("sunset", -30))
    assert day.end == _sun(hass, "sunset", "2026-12-13") - timedelta(minutes=30)
    assert on_that_day({**until("sunset"), "start": 18 * 60}) is None
