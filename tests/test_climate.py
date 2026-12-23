"""Thermostats: a temperature during bands; off, a rest temperature or auto outside."""

from homeassistant.core import HomeAssistant
import pytest
import voluptuous as vol

from custom_components.daybands.engine import User
from custom_components.daybands.schedule import validate_event, validate_program

from .conftest import House, band

ADMIN = User("a", "Anna", True)
HOT = {"temperature": 21, "hvac_mode": "heat"}


def warm(start: str, duration: int, temperature: float = 21, **more) -> dict:
    return {
        **band(start, duration),
        "target": {"temperature": temperature, "hvac_mode": "heat"},
        **more,
    }


@pytest.fixture
async def room(house: House) -> House:
    await house.set("climate.room", "off")
    return house


async def test_a_band_sets_the_temperature_and_switches_off(room: House) -> None:
    await room.start()
    await room.program("climate.room", warm("09:00", 60))
    await room.goto("2026-12-13 09:30")
    assert room.take() == ["set_temperature climate.room heat 21.0"]
    await room.goto("2026-12-13 10:30")
    assert room.take() == ["turn_off climate.room"]


async def test_outside_of_bands_it_rests(room: House) -> None:
    await room.start()
    await room.program("climate.room", warm("09:00", 60), rest={"temperature": 17})
    await room.goto("2026-12-13 10:30")
    assert room.take() == [
        "set_temperature climate.room heat 21.0",
        "set_temperature climate.room heat 17.0",
    ]
    assert room.hass.states.get("climate.room").state == "heat"


async def test_on_already_it_is_set_anyway(room: House) -> None:
    await room.set("climate.room", "heat")
    await room.start()
    await room.program("climate.room", warm("09:00", 60))
    await room.goto("2026-12-13 10:30")
    # The band set it, so the band switches it off.
    assert room.take() == [
        "set_temperature climate.room heat 21.0",
        "turn_off climate.room",
    ]


async def test_the_band_started_last_wins_then_back(room: House) -> None:
    await room.start()
    await room.program("climate.room", warm("09:00", 180, 20), warm("10:00", 60, 23))
    await room.goto("2026-12-13 12:30")
    assert room.take() == [
        "set_temperature climate.room heat 20.0",
        "set_temperature climate.room heat 23.0",
        "set_temperature climate.room heat 20.0",
        "turn_off climate.room",
    ]


async def test_a_change_by_hand_is_left_until_the_end(room: House) -> None:
    await room.start()
    await room.program("climate.room", warm("09:00", 60), rest={"temperature": 17})
    await room.goto("2026-12-13 09:10")
    room.take()
    room.hass.states.async_set("climate.room", "heat", {"temperature": 24})
    await room.goto("2026-12-13 09:50")
    assert room.take() == []
    await room.goto("2026-12-13 10:10")
    assert room.take() == ["set_temperature climate.room heat 17.0"]


async def test_switched_off_by_hand_stays_off(room: House) -> None:
    await room.start()
    await room.program("climate.room", warm("09:00", 60), rest={"temperature": 17})
    await room.goto("2026-12-13 09:10")
    room.take()
    await room.set("climate.room", "off")
    await room.goto("2026-12-13 10:30")
    assert room.take() == []


async def test_unavailable_at_the_end_rests_when_back(room: House) -> None:
    await room.start()
    await room.program("climate.room", warm("09:00", 60), rest={"temperature": 17})
    await room.goto("2026-12-13 09:10")
    room.take()
    await room.set("climate.room", "unavailable")
    await room.goto("2026-12-13 10:30")
    assert room.take() == []
    await room.set("climate.room", "heat")
    assert room.take() == ["set_temperature climate.room heat 17.0"]


async def test_set_only_without_an_end(room: House) -> None:
    await room.set("climate.room", "heat")
    await room.start()
    await room.program("climate.room", warm("23:00", 0, 18, action="on"))
    await room.goto("2026-12-13 23:30")
    assert room.take() == ["set_temperature climate.room heat 18.0"]


async def test_only_a_mode(room: House) -> None:
    await room.start()
    await room.program(
        "climate.room", {**band("09:00", 60), "target": {"hvac_mode": "dry"}}
    )
    await room.goto("2026-12-13 09:30")
    assert room.take() == ["set_hvac_mode climate.room dry"]


async def test_without_a_target_it_switches_on(room: House) -> None:
    await room.start()
    await room.program("climate.room", band("09:00", 60))
    await room.goto("2026-12-13 10:30")
    assert room.take() == ["turn_on climate.room", "turn_off climate.room"]


async def test_a_one_off_event_with_a_temperature(room: House) -> None:
    await room.start()
    await room.program("climate.room", rest={"temperature": 16})
    await room.engine.async_save_event(
        {
            "entity_id": "climate.room",
            "date": "2026-12-13",
            "mode": "time",
            "start": 18 * 60,
            "duration": 120,
            "target": HOT,
        },
        ADMIN,
    )
    await room.goto("2026-12-13 20:30")
    assert room.take() == [
        "set_temperature climate.room heat 21.0",
        "set_temperature climate.room heat 16.0",
    ]
    agenda = room.engine.agenda(1)
    assert agenda[0]["target"] == {"temperature": 21.0, "hvac_mode": "heat"}


async def test_a_light_ignores_a_target(house: House) -> None:
    await house.start()
    await house.program("switch.lamp", warm("09:00", 60), rest={"temperature": 17})
    await house.goto("2026-12-13 10:30")
    assert house.take() == ["turn_on switch.lamp", "turn_off switch.lamp"]


async def test_a_new_temperature_is_applied_at_once(room: House) -> None:
    await room.start()
    await room.program("climate.room", warm("09:00", 120, 20))
    await room.goto("2026-12-13 09:10")
    room.take()
    await room.program("climate.room", warm("09:00", 120, 22))
    assert room.take() == ["set_temperature climate.room heat 22.0"]


def test_what_is_kept() -> None:
    item = validate_program("climate.a", {"items": [warm("09:00", 60)]})["items"][0]
    assert item["target"] == {"temperature": 21.0, "hvac_mode": "heat"}
    # Switching off needs no value; neither do empty ones.
    off = validate_program("climate.a", {"items": [warm("09:00", 0, action="off")]})[
        "items"
    ][0]
    assert "target" not in off
    empty = validate_program(
        "climate.a", {"items": [{**band("09:00", 60), "target": {}}]}
    )
    assert "target" not in empty["items"][0]
    event = validate_event(
        {
            "entity_id": "climate.a",
            "date": "2026-12-13",
            "mode": "time",
            "start": 60,
            "duration": 10,
            "target": {"temperature": "19.5"},
        }
    )
    assert event["target"] == {"temperature": 19.5}


@pytest.mark.parametrize(
    "target",
    [{"temperature": 500}, {"hvac_mode": "off"}, {"hvac_mode": "warm"}, {"x": 1}],
)
def test_refused(target: dict) -> None:
    with pytest.raises(vol.Invalid):
        validate_program(
            "climate.a", {"items": [{**band("09:00", 60), "target": target}]}
        )
    with pytest.raises(vol.Invalid):
        validate_program("climate.a", {"rest": {"temperature": 500}})


async def test_rest_kept_when_an_item_goes(room: House, hass: HomeAssistant) -> None:
    await room.start()
    await room.program(
        "climate.room", warm("09:00", 60), warm("12:00", 60), rest={"temperature": 17}
    )
    key = next(o["key"] for o in room.engine.agenda(1) if "720" in o["key"])
    await room.engine.async_delete_item("climate.room", key, ADMIN)
    assert room.engine.programs["climate.room"]["rest"] == {"temperature": 17.0}


async def test_a_restart_during_and_after_a_band(room: House) -> None:
    await room.start()
    await room.program("climate.room", warm("09:00", 60), rest={"temperature": 17})
    await room.goto("2026-12-13 09:10")
    room.take()
    room.stop()
    room.sleep_until("2026-12-13 09:30")
    await room.start()
    # Still in the band: nothing is sent again.
    assert room.take() == []
    room.stop()
    room.sleep_until("2026-12-13 11:00")
    await room.start()
    assert room.take() == ["set_temperature climate.room heat 17.0"]


AUTO = {"hvac_modes": ["off", "heat", "auto"]}


async def test_outside_of_bands_back_to_auto(room: House) -> None:
    await room.set("climate.room", "off", AUTO)
    await room.start()
    await room.program("climate.room", warm("09:00", 60), rest={"hvac_mode": "auto"})
    await room.goto("2026-12-13 10:30")
    # The mode only: the thermostat's own schedule picks the temperature.
    assert room.take() == [
        "set_temperature climate.room heat 21.0",
        "set_hvac_mode climate.room auto",
    ]
    assert room.hass.states.get("climate.room").state == "auto"


async def test_auto_without_auto_switches_off(room: House) -> None:
    # A shared program asks for auto: a member that has none is switched off.
    await room.set("climate.room", "off", {"hvac_modes": ["off", "heat"]})
    await room.start()
    await room.program("climate.room", warm("09:00", 60), rest={"hvac_mode": "auto"})
    await room.goto("2026-12-13 10:30")
    assert room.take() == [
        "set_temperature climate.room heat 21.0",
        "turn_off climate.room",
    ]


async def test_auto_switched_off_by_hand_stays_off(room: House) -> None:
    await room.set("climate.room", "off", AUTO)
    await room.start()
    await room.program("climate.room", warm("09:00", 60), rest={"hvac_mode": "auto"})
    await room.goto("2026-12-13 09:30")
    room.take()
    await room.set("climate.room", "off", AUTO)
    await room.goto("2026-12-13 10:30")
    assert room.take() == []


async def test_auto_when_back_from_unavailable(room: House) -> None:
    await room.set("climate.room", "off", AUTO)
    await room.start()
    await room.program("climate.room", warm("09:00", 60), rest={"hvac_mode": "auto"})
    await room.goto("2026-12-13 09:30")
    room.take()
    await room.set("climate.room", "unavailable")
    await room.goto("2026-12-13 10:30")
    assert room.take() == []
    await room.set("climate.room", "heat", {**AUTO, "temperature": 21})
    await room.goto("2026-12-13 10:31")
    assert room.take() == ["set_hvac_mode climate.room auto"]


def test_rest_choices() -> None:
    assert validate_program("climate.a", {"rest": {"hvac_mode": "auto"}})["rest"] == {
        "hvac_mode": "auto"
    }
    # Saved by 0.6.0: still the same.
    assert validate_program("climate.a", {"rest": {"temperature": 17}})["rest"] == {
        "temperature": 17.0
    }
    for wrong in (
        {"hvac_mode": "heat"},
        {"hvac_mode": "auto", "temperature": 17},
        {},
    ):
        with pytest.raises(vol.Invalid):
            validate_program("climate.a", {"rest": wrong})
