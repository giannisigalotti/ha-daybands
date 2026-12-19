"""A condition that is a template."""

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
import pytest
import voluptuous as vol

from custom_components.daybands.engine import Refused, User
from custom_components.daybands.schedule import occurrences, validate_program

from .conftest import House, band

LAMP = "switch.lamp"
ADMIN = User("a", "Anna", True)
LUCA = User("l", "Luca", False)
DRY = "{{ is_state('sensor.rain', 'off') and states('sensor.mm') | float(0) < 1 }}"


def when(template: str) -> dict:
    return {**band("07:00", 60), "only_if": {"template": template}}


async def test_it_runs_when_the_template_is_true(house: House) -> None:
    house.hass.states.async_set("sensor.rain", "off")
    house.hass.states.async_set("sensor.mm", "0.2")
    await house.start()
    await house.program(LAMP, when(DRY))
    await house.goto("2026-12-14 07:01")
    assert house.take() == ["turn_on switch.lamp"]


async def test_it_is_skipped_when_it_is_false(house: House) -> None:
    house.hass.states.async_set("sensor.rain", "on")
    house.hass.states.async_set("sensor.mm", "0")
    await house.start()
    await house.program(LAMP, when(DRY))
    await house.goto("2026-12-13 08:00")
    house.sleep_until("2026-12-14 06:00")
    await house.goto("2026-12-14 07:05")
    assert house.take() == []
    shown = house.engine.describe(LAMP)
    assert shown["status"] == "skipped"
    assert shown["skipped"]["template"] == DRY
    assert shown["skipped"]["entity_id"] is None
    assert shown["skipped"]["error"] is None


@pytest.mark.parametrize(
    ("template", "error"),
    [("{{ 'maybe' }}", "not true or false"), ("{{ 1 / 0 }}", "division")],
)
async def test_what_it_cannot_read_counts_as_false(
    house: House, template: str, error: str
) -> None:
    await house.start()
    await house.program(LAMP, when(template))
    await house.goto("2026-12-14 07:05")
    assert house.take() == []
    assert error in house.engine.describe(LAMP)["skipped"]["error"]


async def test_a_template_that_is_not_written_properly(house: House) -> None:
    await house.start()
    with pytest.raises(vol.Invalid, match="template"):
        await house.program(LAMP, when("{{ is_state('a', }}"))
    with pytest.raises(vol.Invalid):
        validate_program(LAMP, {"items": [when("  ")]})
    with pytest.raises(vol.Invalid):
        validate_program(LAMP, {"items": [when("x" * 1001)]})


async def test_only_an_administrator_writes_one(house: House) -> None:
    await house.start()
    await house.engine.async_set_allowed({LAMP: 60})
    event = {
        "entity_id": LAMP,
        "date": "2026-12-13",
        "mode": "time",
        "start": 12 * 60,
        "duration": 30,
        "only_if": {"template": "{{ true }}"},
    }
    with pytest.raises(Refused, match="unauthorized"):
        await house.engine.async_save_event(event, LUCA)
    await house.engine.async_save_event(event, ADMIN)
    assert len(house.engine.events) == 1


async def test_different_templates_are_different_items(house: House) -> None:
    program = validate_program(
        LAMP, {"items": [when("{{ true }}"), when("{{ false }}")]}
    )
    keys = {o.key for o in occurrences(house.hass, program, dt_util.utcnow())}
    assert len({k.split("@")[0] for k in keys}) == 2


async def test_the_test_command(hass: HomeAssistant, hass_ws_client) -> None:
    assert await async_setup_component(hass, "websocket_api", {})
    result = await hass.config_entries.flow.async_init(
        "daybands", context={"source": "user"}
    )
    await hass.config_entries.flow.async_configure(result["flow_id"], {})
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)
    ask = {"type": "daybands/template_test"}
    for template, result, error in (
        ("{{ 1 == 1 }}", True, None),
        ("{{ 1 == 2 }}", False, None),
        ("{{ 'maybe' }}", False, "not true or false"),
        ("{{ is_state('a', }}", None, "not valid"),
    ):
        await client.send_json_auto_id({**ask, "template": template})
        reply = (await client.receive_json())["result"]
        assert reply["result"] is result
        assert (error is None) == (reply["error"] is None)
        if error:
            assert error in reply["error"]
