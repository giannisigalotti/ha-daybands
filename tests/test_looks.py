"""Name, icon and colour of an object, the same in every card."""

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
import pytest
import voluptuous as vol

from custom_components.daybands.schedule import validate_look


async def _client(hass: HomeAssistant, hass_ws_client):
    assert await async_setup_component(hass, "websocket_api", {})
    result = await hass.config_entries.flow.async_init(
        "daybands", context={"source": "user"}
    )
    await hass.config_entries.flow.async_configure(result["flow_id"], {})
    await hass.async_block_till_done()
    return await hass_ws_client(hass)


async def _ask(client, **message) -> dict:
    await client.send_json_auto_id(message)
    return await client.receive_json()


def test_empty_fields_are_not_kept() -> None:
    assert validate_look({"name": " Sala ", "icon": "", "color": "blue"}) == {
        "name": "Sala",
        "color": "blue",
    }
    assert validate_look({}) == {}
    with pytest.raises(vol.Invalid):
        validate_look({"name": "x" * 101})
    with pytest.raises(vol.Invalid):
        validate_look({"size": "big"})


async def test_saved_and_sent_to_every_card(
    hass: HomeAssistant, hass_ws_client
) -> None:
    client = await _client(hass, hass_ws_client)
    weekly = await _ask(client, type="daybands/subscribe", entities=["light.a"])
    assert (await client.receive_json())["event"]["looks"] == {}
    assert weekly["success"]
    calendar = await _ask(client, type="daybands/agenda", days=1)
    assert calendar["success"]
    assert (await client.receive_json())["event"]["looks"] == {}

    look = {"name": "Sala", "icon": "mdi:sofa", "color": "blue"}
    await client.send_json_auto_id(
        {"type": "daybands/look_save", "entity_id": "light.a", "look": look}
    )
    # Both subscriptions hear of it, and the change is answered.
    replies = [await client.receive_json() for _ in range(3)]
    events = [r for r in replies if r["type"] == "event"]
    assert len(events) == 2
    assert all(e["event"]["looks"] == {"light.a": look} for e in events)
    assert any(r["type"] == "result" and r["success"] for r in replies)

    engine = hass.config_entries.async_entries("daybands")[0].runtime_data
    assert engine.looks == {"light.a": look}


async def test_reset_and_import(hass: HomeAssistant, hass_ws_client) -> None:
    client = await _client(hass, hass_ws_client)
    engine = hass.config_entries.async_entries("daybands")[0].runtime_data
    save = {"type": "daybands/look_save", "entity_id": "light.a"}

    assert (await _ask(client, **save, look={"color": "red"}))["success"]
    # A card's own look comes in only when nothing was chosen yet.
    assert (await _ask(client, **save, look={"color": "green"}, only_new=True))[
        "success"
    ]
    assert engine.looks == {"light.a": {"color": "red"}}
    assert (
        await _ask(
            client,
            type="daybands/look_save",
            entity_id="light.b",
            look={"name": "B"},
            only_new=True,
        )
    )["success"]
    assert engine.looks["light.b"] == {"name": "B"}

    # All empty: back to Home Assistant's name and icon, and a card's own look
    # is not brought in again.
    assert (await _ask(client, **save, look={"name": "", "color": ""}))["success"]
    assert engine.looks["light.a"] == {}
    assert (await _ask(client, **save, look={"color": "green"}, only_new=True))[
        "success"
    ]
    assert engine.looks["light.a"] == {}


async def test_only_admins(
    hass: HomeAssistant, hass_ws_client, hass_admin_user
) -> None:
    client = await _client(hass, hass_ws_client)
    hass_admin_user.groups = []
    reply = await _ask(
        client, type="daybands/look_save", entity_id="light.a", look={"name": "x"}
    )
    assert not reply["success"]
    assert reply["error"]["code"] == "unauthorized"
