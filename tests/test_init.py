"""Setup of the integration, with a real input_boolean."""

from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.setup import async_setup_component

from custom_components.daybands.const import DOMAIN, STORAGE_KEY

from .conftest import band


async def test_setup_and_remove(hass: HomeAssistant, freezer, hass_storage) -> None:
    await hass.config.async_set_time_zone("Europe/Rome")
    freezer.move_to("2026-12-13 07:00:00+00:00")
    assert await async_setup_component(
        hass, "input_boolean", {"input_boolean": {"test": None}}
    )
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    entry = result["result"]
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED

    await entry.runtime_data.async_set_program(
        "input_boolean.test", {"items": [band("08:00", 30)]}
    )
    await hass.async_block_till_done()
    assert hass.states.get("input_boolean.test").state == "on"

    assert await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert STORAGE_KEY not in hass_storage
