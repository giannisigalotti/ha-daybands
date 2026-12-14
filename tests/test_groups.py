"""Weekly programs shared by several objects."""

from datetime import datetime

import pytest
import voluptuous as vol

from custom_components.daybands.engine import Refused, User

from .conftest import House, band, run

LAMP = "switch.lamp"
PATH = "light.path"
PORCH = "light.porch"
ADMIN = User("a", "Admin", True)


def shared(*items: dict) -> dict:
    return {"enabled": True, "always_off": False, "items": list(items)}


async def group(house: House, *entities: str, start: str = "09:00") -> None:
    await house.engine.async_set_program(
        entities[0], shared(band(start, 2)), list(entities)
    )
    await house.hass.async_block_till_done()


async def test_bands_work_for_each_member(house: House) -> None:
    house.hass.states.async_set(PATH, "off")
    await house.start()
    await group(house, LAMP, PATH)
    await house.goto("2026-12-13 09:30")
    assert sorted(house.take()) == [
        f"turn_off {PATH}",
        f"turn_off {LAMP}",
        f"turn_on {PATH}",
        f"turn_on {LAMP}",
    ]
    assert house.engine.describe(PATH)["members"] == [LAMP, PATH]


async def test_change_from_any_member_and_survive_a_restart(house: House) -> None:
    await house.start()
    await group(house, LAMP, PATH)
    # No list of entities: it stays with those who share it.
    await house.engine.async_set_program(PATH, shared(band("10:00", 5)))
    assert house.engine.programs[LAMP]["items"][0]["start"] == 600
    house.stop()
    await house.start()
    assert house.engine.members(LAMP) == [LAMP, PATH]


async def test_who_leaves_keeps_a_copy(house: House) -> None:
    await house.start()
    await group(house, LAMP, PATH, PORCH)
    revision = house.engine.revision(LAMP)
    await house.engine.async_set_program(LAMP, shared(band("09:00", 2)), [LAMP, PATH])
    assert house.engine.members(LAMP) == [LAMP, PATH]
    assert house.engine.members(PORCH) == [PORCH]
    assert house.engine.programs[PORCH]["items"][0]["duration"] == 2
    assert house.engine.revision(LAMP) != revision
    # A group of one is no group.
    await house.engine.async_set_program(PATH, shared(band("09:00", 2)), [PATH])
    assert "group" not in house.engine.programs[PATH]
    assert "group" not in house.engine.programs[LAMP]
    assert "members" not in house.engine.describe(LAMP)


async def test_moving_to_another_group(house: House) -> None:
    await house.start()
    await group(house, LAMP, PATH)
    await group(house, PORCH, PATH, start="11:00")
    assert house.engine.members(PATH) == [PORCH, PATH] or sorted(
        house.engine.members(PATH)
    ) == [PATH, PORCH]
    assert house.engine.members(LAMP) == [LAMP]


async def test_delete_and_refusals(house: House) -> None:
    await house.start()
    with pytest.raises(vol.Invalid):
        await house.engine.async_set_program(
            LAMP, shared(band("09:00", 2)), [LAMP, "script.night"]
        )
    with pytest.raises(vol.Invalid):
        await house.engine.async_set_program(
            "script.night", shared(run("09:00")), ["script.night", "script.night"]
        )
    assert house.engine.programs == {}
    await group(house, LAMP, PATH)
    await house.engine.async_set_program(LAMP, None)
    assert house.engine.programs == {}


async def test_skip_leaves_out_all(house: House) -> None:
    house.hass.states.async_set(PATH, "off")
    await house.start()
    await group(house, LAMP, PATH)
    found = [
        o
        for o in house.engine.agenda(1)
        if datetime.fromisoformat(o["start"]) == house.clock("2026-12-13 09:00")
    ]
    assert len(found) == 2 and found[0]["group"] == found[1]["group"] is not None
    await house.engine.async_skip(LAMP, found[0]["key"], True, ADMIN)
    await house.goto("2026-12-13 09:30")
    assert house.take() == []
    await house.engine.async_skip(PATH, found[0]["key"], False, ADMIN)
    assert house.engine.skips == {}


async def test_delete_from_the_calendar(house: House) -> None:
    house.hass.states.async_set(PATH, "off")
    await house.start()
    await house.engine.async_set_program(
        LAMP, shared(band("09:00", 2), band("11:00", 2)), [LAMP, PATH]
    )

    def keys(start: str) -> list[str]:
        return [
            o["key"]
            for o in house.engine.agenda(2)
            if datetime.fromisoformat(o["start"]) == house.clock(start)
        ]

    key = keys("2026-12-13 09:00")[0]
    with pytest.raises(Refused, match="unauthorized"):
        await house.engine.async_delete_item(LAMP, key, User("u", "Anna", False))
    await house.engine.async_delete_item(PATH, key, ADMIN)
    # Gone for both, on every day.
    assert not keys("2026-12-13 09:00") and not keys("2026-12-14 09:00")
    assert [i["start"] for i in house.engine.programs[LAMP]["items"]] == [660]
    assert house.engine.members(LAMP) == [LAMP, PATH]
    with pytest.raises(Refused, match="not_found"):
        await house.engine.async_delete_item(LAMP, key, ADMIN)
    # The last one: nothing is left of the program.
    await house.engine.async_delete_item(LAMP, keys("2026-12-14 11:00")[0], ADMIN)
    assert house.engine.programs == {}
