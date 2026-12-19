"""A band that ends at a time of day."""

import pytest
import voluptuous as vol

from custom_components.daybands.engine import User
from custom_components.daybands.schedule import validate_program

from .conftest import House, band

LAMP = "switch.lamp"
ADMIN = User("a", "Anna", True)


def until(at: int) -> dict:
    return {"mode": "time", "at": at}


def ends(start: str, at: int) -> dict:
    return {**band(start, 0), "until": until(at)}


async def test_it_ends_at_the_time(house: House) -> None:
    await house.start()
    await house.program(LAMP, ends("07:00", 9 * 60 + 30))
    await house.goto("2026-12-13 08:00")
    assert house.take() == ["turn_on switch.lamp"]
    await house.goto("2026-12-13 09:29")
    assert house.take() == []
    await house.goto("2026-12-13 09:30")
    assert house.take() == ["turn_off switch.lamp"]


async def test_past_midnight_it_ends_the_next_day(house: House) -> None:
    house.sleep_until("2026-12-13 20:00")
    await house.start()
    await house.program(LAMP, ends("22:00", 60))
    await house.goto("2026-12-13 22:30")
    assert house.take() == ["turn_on switch.lamp"]
    await house.goto("2026-12-14 00:59")
    assert house.take() == []
    await house.goto("2026-12-14 01:00")
    assert house.take() == ["turn_off switch.lamp"]


async def test_the_same_time_lasts_a_day(house: House) -> None:
    house.sleep_until("2026-12-13 20:00")
    await house.start()
    await house.program(LAMP, ends("22:00", 22 * 60))
    await house.goto("2026-12-14 21:59")
    assert house.take() == ["turn_on switch.lamp"]


def test_the_time_is_needed_and_has_no_offset() -> None:
    with pytest.raises(vol.Invalid):
        validate_program(
            LAMP, {"items": [{**band("07:00", 0), "until": {"mode": "time"}}]}
        )
    with pytest.raises(vol.Invalid):
        validate_program(
            LAMP,
            {"items": [{**band("07:00", 0), "until": {"mode": "time", "at": 1440}}]},
        )
    item = validate_program(
        LAMP,
        {
            "items": [
                {**band("07:00", 0), "until": {"mode": "time", "at": 600, "offset": 30}}
            ]
        },
    )["items"][0]
    assert item["until"] == {"mode": "time", "at": 600, "offset": 0}
    item = validate_program(
        LAMP, {"items": [{**band("07:00", 0), "until": {"mode": "sunset", "at": 600}}]}
    )["items"][0]
    assert item["until"] == {"mode": "sunset", "offset": 0}


async def test_a_one_off_event_ends_at_the_time(house: House) -> None:
    await house.start()
    await house.engine.async_save_event(
        {
            "entity_id": LAMP,
            "date": "2026-12-13",
            "mode": "time",
            "start": 9 * 60,
            "until": until(10 * 60 + 15),
        },
        ADMIN,
    )
    [event] = house.engine.events.values()
    assert event["duration"] == 0
    await house.goto("2026-12-13 10:14")
    assert house.take() == ["turn_on switch.lamp"]
    await house.goto("2026-12-13 10:15")
    assert house.take() == ["turn_off switch.lamp"]
    assert event["until"]["at"] == 615
