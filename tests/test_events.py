"""One-off events, skips and who may do what."""

import pytest
import voluptuous as vol

from custom_components.daybands.engine import Refused, User

from .conftest import House, band

LAMP = "switch.lamp"
ON = f"turn_on {LAMP}"
OFF = f"turn_off {LAMP}"
ADMIN = User("a", "Admin", True)
ANNA = User("u", "Anna", False)
BOB = User("v", "Bob", False)


def once(start: str, duration: int, date: str = "2026-12-13", **more) -> dict:
    hours, minutes = start.split(":")
    return {
        "entity_id": LAMP,
        "date": date,
        "mode": "time",
        "start": int(hours) * 60 + int(minutes),
        "duration": duration,
        **more,
    }


def key_of(house: House, start: str) -> str:
    """Key of the occurrence that starts at a local moment."""
    moment = house.clock(start).timestamp()
    from datetime import datetime

    return next(
        o["key"]
        for o in house.engine.agenda(14)
        if datetime.fromisoformat(o["start"]).timestamp() == moment
    )


async def test_event_runs_once_and_disappears(house: House) -> None:
    await house.start()
    await house.engine.async_save_event(once("09:00", 2), ADMIN)
    await house.goto("2026-12-13 09:30")
    assert house.take() == [ON, OFF]
    await house.goto("2026-12-14 09:30")
    assert house.take() == []
    assert house.engine.events == {}


async def test_event_next_week_and_restart(house: House) -> None:
    await house.start()
    await house.engine.async_save_event(once("09:00", 13, "2026-12-28"), ADMIN)
    house.stop()
    await house.start()
    await house.goto("2026-12-28 09:12")
    assert house.take() == [ON]
    await house.goto("2026-12-28 09:13")
    assert house.take() == [OFF]


@pytest.mark.parametrize(
    ("data", "code"),
    [(once("07:00", 30), "past"), (once("09:00", 30, "2028-01-01"), "too_far")],
)
async def test_event_refused(house: House, data: dict, code: str) -> None:
    await house.start()
    with pytest.raises(Refused, match=code):
        await house.engine.async_save_event(data, ADMIN)


async def test_event_invalid(house: House) -> None:
    await house.start()
    for data in (once("09:00", 0), once("09:00", 10, "tomorrow")):
        with pytest.raises(vol.Invalid):
            await house.engine.async_save_event(data, ADMIN)


async def test_delete_running_event_switches_off(house: House) -> None:
    await house.start()
    event_id = await house.engine.async_save_event(once("07:30", 60), ADMIN)
    await house.hass.async_block_till_done()
    assert house.take() == [ON]
    await house.engine.async_delete_event(event_id, ADMIN)
    await house.hass.async_block_till_done()
    assert house.take() == [OFF]


async def test_skip_one_week_only(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("09:00", 30))
    await house.engine.async_skip(LAMP, key_of(house, "2026-12-13 09:00"), True, ANNA)
    skipped = [o for o in house.engine.agenda(2) if o["skipped_by"]]
    assert [o["skipped_by"] for o in skipped] == ["Anna"]
    await house.goto("2026-12-13 10:00")
    assert house.take() == []
    await house.goto("2026-12-14 09:30")
    assert house.take() == [ON, OFF]


async def test_skip_during_the_band_and_undo(house: House) -> None:
    await house.start()
    await house.program(LAMP, band("07:30", 60))
    assert house.take() == [ON]
    key = key_of(house, "2026-12-13 07:30")
    await house.engine.async_skip(LAMP, key, True, ANNA)
    await house.hass.async_block_till_done()
    assert house.take() == [OFF]
    await house.engine.async_skip(LAMP, key, False, BOB)
    await house.hass.async_block_till_done()
    assert house.take() == [ON]


async def test_suspended_entity_ignores_events(house: House) -> None:
    await house.start()
    await house.program(LAMP, enabled=False)
    await house.engine.async_save_event(once("09:00", 10), ADMIN)
    await house.goto("2026-12-13 10:00")
    assert house.take() == []
    assert [o["suspended"] for o in house.engine.agenda(1)] == [True]


async def test_users_only_where_allowed(house: House) -> None:
    await house.start()
    save = house.engine.async_save_event
    with pytest.raises(Refused, match="not_allowed"):
        await save(once("09:00", 10), ANNA)
    await house.engine.async_set_allowed({LAMP: 60})
    with pytest.raises(Refused, match="too_long"):
        await save(once("09:00", 61), ANNA)
    event_id = await save(once("09:00", 30), ANNA)
    # One after the other they count together, also through a third one.
    await save(once("10:00", 10), BOB)
    with pytest.raises(Refused, match="too_long"):
        await save(once("09:30", 31), ANNA)
    with pytest.raises(Refused, match="unauthorized"):
        await save(once("09:00", 20), BOB, event_id)
    with pytest.raises(Refused, match="unauthorized"):
        await house.engine.async_delete_event(event_id, BOB)
    # An administrator changes it, and it stays of who made it.
    await save(once("09:00", 500), ADMIN, event_id)
    assert house.engine.events[event_id]["user_name"] == "Anna"
    await house.engine.async_delete_event(event_id, ANNA)


async def test_event_until_the_sun(house: House) -> None:
    await house.start()
    night = once("22:00", 0, until={"mode": "sunrise"})
    await house.engine.async_save_event(night, ADMIN)
    (only,) = house.engine.agenda(2)
    assert only["end"] > only["start"]
    assert only["event"]["until"] == {"mode": "sunrise", "offset": 0}
    # The sunset of that day is already behind.
    with pytest.raises(Refused, match="no_end"):
        await house.engine.async_save_event(
            once("23:00", 0, until={"mode": "sunset"}), ADMIN
        )


async def test_length_until_the_sun_counts_for_the_limit(house: House) -> None:
    await house.start()
    await house.engine.async_set_allowed({LAMP: 60})
    with pytest.raises(Refused, match="too_long"):
        await house.engine.async_save_event(
            once("22:00", 0, until={"mode": "sunrise"}), ANNA
        )


PUMP = "switch.pump"


def together(start: str, duration: int, *entities: str, **more) -> dict:
    event = once(start, duration, **more)
    del event["entity_id"]
    return {**event, "entities": list(entities or (LAMP, PUMP))}


async def test_event_on_more_objects(house: House) -> None:
    await house.start()
    await house.set(PUMP, "off")
    await house.engine.async_save_event(together("09:00", 10), ADMIN)
    assert len({e["group"] for e in house.engine.events.values()}) == 1
    await house.goto("2026-12-13 09:30")
    assert sorted(house.take()) == [
        f"turn_off {LAMP}",
        f"turn_off {PUMP}",
        f"turn_on {LAMP}",
        f"turn_on {PUMP}",
    ]


async def test_change_the_objects_of_an_event(house: House) -> None:
    await house.start()
    await house.set(PUMP, "off")
    first = await house.engine.async_save_event(together("07:30", 60), ADMIN)
    await house.hass.async_block_till_done()
    assert sorted(house.take()) == [f"turn_on {LAMP}", f"turn_on {PUMP}"]
    # One object taken out: only that one is switched off.
    await house.engine.async_save_event(together("07:30", 60, LAMP), ADMIN, first)
    await house.hass.async_block_till_done()
    assert house.take() == [f"turn_off {PUMP}"]
    assert list(house.engine.events) == [first]
    assert "group" not in house.engine.events[first]


async def test_skip_and_delete_together(house: House) -> None:
    await house.start()
    await house.set(PUMP, "off")
    first = await house.engine.async_save_event(together("09:00", 10), ADMIN)
    await house.engine.async_skip(LAMP, key_of(house, "2026-12-13 09:00"), True, ANNA)
    assert [o["skipped_by"] for o in house.engine.agenda(1)] == ["Anna", "Anna"]
    other = house.engine.agenda(1)[1]
    await house.engine.async_skip(other["entity_id"], other["key"], False, BOB)
    assert [o["skipped_by"] for o in house.engine.agenda(1)] == [None, None]
    await house.engine.async_delete_event(first, ADMIN)
    assert house.engine.events == {}


async def test_users_need_every_object(house: House) -> None:
    await house.start()
    await house.engine.async_set_allowed({LAMP: 60})
    with pytest.raises(Refused, match="not_allowed"):
        await house.engine.async_save_event(together("09:00", 10), ANNA)
    assert house.engine.events == {}
    await house.engine.async_set_allowed({LAMP: 60, PUMP: 30})
    with pytest.raises(Refused, match="too_long"):
        await house.engine.async_save_event(together("09:00", 45), ANNA)
    first = await house.engine.async_save_event(together("09:00", 30), ANNA)
    # Changing it does not count the event against itself.
    await house.engine.async_save_event(together("09:10", 30), ANNA, first)
    assert len(house.engine.events) == 2


async def test_objects_that_do_not_go_together(house: House) -> None:
    await house.start()
    with pytest.raises(Refused, match="mixed"):
        await house.engine.async_save_event(
            together("09:00", 10, LAMP, "script.hello"), ADMIN
        )
    for bad in ([], [LAMP, LAMP]):
        with pytest.raises(vol.Invalid):
            await house.engine.async_save_event(
                {**together("09:00", 10), "entities": bad}, ADMIN
            )
