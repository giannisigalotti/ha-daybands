"""Values given to a script when it is run."""

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
import pytest
import voluptuous as vol

from custom_components.daybands.engine import User
from custom_components.daybands.schedule import validate_event, validate_program

from .conftest import House, band, run

ADMIN = User("a", "Anna", True)
VARS = {"level": 30, "room": "Camera", "tv_off": True, "scenes": ["a", "b"]}


def event(variables, entity="script.night", **more) -> dict:
    return {
        "entity_id": entity,
        "date": "2026-12-13",
        "mode": "time",
        "start": 9 * 60,
        "variables": variables,
        **more,
    }


async def test_a_script_is_given_its_values(house: House) -> None:
    await house.start()
    await house.program("script.night", {**run("09:00"), "variables": VARS})
    await house.goto("2026-12-13 09:30")
    assert house.take() == ["turn_on script.night"]
    assert house.given == [VARS]


async def test_without_values_nothing_is_added(house: House) -> None:
    await house.start()
    await house.program("script.night", run("09:00"), run("09:10"))
    await house.goto("2026-12-13 09:30")
    assert house.take() == ["turn_on script.night"] * 2
    assert house.given == []


async def test_two_runs_at_once_with_different_values(house: House) -> None:
    await house.start()
    await house.program(
        "script.night",
        {**run("09:00"), "variables": {"level": 10}},
        {**run("09:00"), "variables": {"level": 90}},
    )
    await house.goto("2026-12-13 09:30")
    assert sorted(v["level"] for v in house.given) == [10, 90]


async def test_a_one_off_event_gives_its_values(house: House) -> None:
    await house.start()
    await house.engine.async_save_event(event({"level": 5}), ADMIN)
    await house.goto("2026-12-13 09:30")
    assert house.take() == ["turn_on script.night"]
    assert house.given == [{"level": 5}]


async def test_values_are_kept_with_the_program(house: House) -> None:
    await house.start()
    await house.program("script.night", {**run("09:00"), "variables": VARS})
    assert house.engine.programs["script.night"]["items"][0]["variables"] == VARS
    assert house.engine.describe("script.night")["items"][0]["variables"] == VARS


def test_only_scripts_have_values() -> None:
    program = validate_program(
        "light.lamp", {"items": [{**band("07:00", 10), "variables": {"a": 1}}]}
    )
    assert "variables" not in program["items"][0]
    program = validate_program(
        "script.night", {"items": [{**run("07:00"), "variables": {}}]}
    )
    assert "variables" not in program["items"][0]
    assert "variables" not in validate_event(event({}, "light.lamp", duration=10))


@pytest.mark.parametrize(
    "bad",
    [
        {"1x": 1},
        {"a b": 1},
        {"a": {"nested": 1}},
        {"a": None},
        {"a": "x" * 256},
        {"a": list(range(21))},
        {f"v{i}": i for i in range(21)},
        [1],
    ],
)
def test_values_that_a_script_cannot_use(bad) -> None:
    with pytest.raises(vol.Invalid):
        validate_program(
            "script.night", {"items": [{**run("07:00"), "variables": bad}]}
        )


async def test_the_fields_of_a_script(hass: HomeAssistant, hass_ws_client) -> None:
    assert await async_setup_component(
        hass,
        "script",
        {
            "script": {
                "night": {
                    "alias": "Night",
                    "fields": {
                        "level": {
                            "name": "Level",
                            "required": True,
                            "default": 30,
                            "selector": {"number": {"min": 0, "max": 100}},
                        }
                    },
                    "sequence": [],
                },
                "plain": {"sequence": []},
            }
        },
    )
    assert await async_setup_component(hass, "websocket_api", {})
    assert await async_setup_component(hass, DOMAIN_NAME, {})
    client = await hass_ws_client(hass)
    ask = {"type": "daybands/script_fields"}
    await client.send_json_auto_id({**ask, "entity_id": "script.night"})
    fields = (await client.receive_json())["result"]
    assert fields["level"]["selector"]["number"]["max"] == 100
    assert fields["level"]["default"] == 30
    await client.send_json_auto_id({**ask, "entity_id": "script.plain"})
    assert (await client.receive_json())["result"] == {}
    await client.send_json_auto_id({**ask, "entity_id": "light.lamp"})
    assert (await client.receive_json())["result"] == {}


DOMAIN_NAME = "daybands"
