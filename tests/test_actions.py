"""What only switches on, or only off."""

import pytest
import voluptuous as vol

from custom_components.daybands.engine import Refused

from .conftest import House, band, run
from .test_engine import LAMP, OFF, ON, notifications
from .test_events import ADMIN, ANNA, once


def only(action: str, start: str) -> dict:
    return {**band(start, 0), "action": action}


async def test_only_on_is_left_on(house: House) -> None:
    await house.start()
    await house.program(LAMP, only("on", "09:00"))
    await house.goto("2026-12-13 12:00")
    assert house.take() == [ON]
    assert house.engine.memory == {}
    # Not again after a restart, nor the next day while it is already on.
    house.stop()
    await house.start()
    await house.goto("2026-12-14 09:30")
    assert house.take() == []


async def test_only_off_switches_off_whatever_switched_on(house: House) -> None:
    await house.set(LAMP, "on")
    await house.start()
    await house.program(LAMP, only("off", "23:30"))
    await house.goto("2026-12-13 23:45")
    assert house.take() == [OFF]
    # Switched on again by hand: left alone until the next time.
    await house.set(LAMP, "on")
    await house.goto("2026-12-14 12:00")
    assert house.take() == []
    await house.goto("2026-12-14 23:30")
    assert house.take() == [OFF]


async def test_only_off_is_retried_then_notified(house: House) -> None:
    await house.set(LAMP, "on")
    await house.start()
    await house.program(LAMP, only("off", "09:00"))
    house.broken.add(LAMP)
    await house.goto("2026-12-13 10:00")
    assert house.take() == [OFF] * 4
    assert notifications(house.hass) == [f"daybands_stuck_on_{LAMP}"]


async def test_only_off_during_a_band(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 120), only("off", "10:00"))
    await house.goto("2026-12-13 10:05")
    assert house.take() == [ON, OFF]
    assert house.engine.describe(LAMP)["status"] is None
    # What somebody switches on afterwards is theirs, also when the band ends.
    await house.set(LAMP, "on")
    await house.goto("2026-12-13 12:00")
    assert house.take() == []


async def test_only_on_when_a_band_ends(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60), only("on", "10:00"))
    await house.goto("2026-12-13 11:00")
    assert house.take() == [ON]
    assert house.hass.states.get(LAMP).state == "on"


async def test_only_on_during_a_band(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 60), only("on", "09:30"))
    await house.goto("2026-12-13 11:00")
    assert house.take() == [ON, OFF]


async def test_only_on_with_a_condition(house: House) -> None:
    await house.set("switch.rain", "on")
    await house.start()
    item = {
        **only("on", "09:00"),
        "only_if": {"entity_id": "switch.rain", "state": "off"},
    }
    await house.program(LAMP, item)
    await house.goto("2026-12-13 10:00")
    assert house.take() == []
    assert house.engine.describe(LAMP)["status"] == "skipped"


async def test_event_only_on_and_off(house: House) -> None:
    await house.start()
    await house.engine.async_save_event(once("09:00", 30, action="on"), ADMIN)
    await house.engine.async_save_event(once("10:00", 0, action="off"), ADMIN)
    on, off = house.engine.agenda(1)
    assert (on["action"], on["start"]) == ("on", on["end"])
    assert off["action"] == "off"
    await house.goto("2026-12-13 11:00")
    assert house.take() == [ON, OFF]


async def test_who_has_a_limit_cannot_only_switch_on(house: House) -> None:
    await house.start()
    await house.engine.async_set_allowed({LAMP: 60})
    with pytest.raises(Refused, match="only_on"):
        await house.engine.async_save_event(once("09:00", 0, action="on"), ANNA)
    await house.engine.async_save_event(once("09:00", 0, action="off"), ANNA)
    await house.engine.async_set_allowed({LAMP: 1440})
    await house.engine.async_save_event(once("09:00", 0, action="on"), ANNA)


async def test_scripts_have_no_action(house: House) -> None:
    await house.start()
    await house.program("script.hello", {**run("09:00"), "action": "off"})
    assert "action" not in house.engine.programs["script.hello"]["items"][0]
    with pytest.raises(vol.Invalid):
        await house.program(LAMP, {**band("09:00", 0), "action": "toggle"})
