"""WebSocket commands used by the card."""

from __future__ import annotations

from typing import Any

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util
import voluptuous as vol

from .const import DOMAIN
from .engine import Engine
from .presets import PresetError
from .schedule import validate_program, week_sun_times

WS_SUBSCRIBE = f"{DOMAIN}/subscribe"
WS_SAVE = f"{DOMAIN}/save"
WS_PRESETS = f"{DOMAIN}/presets"
WS_PRESET_SAVE = f"{DOMAIN}/preset_save"
WS_PRESET_DELETE = f"{DOMAIN}/preset_delete"

PRESET_OBJECT = vol.Schema(
    {vol.Required("entity_id"): cv.entity_id, vol.Required("items"): list}
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the commands."""
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_save)
    websocket_api.async_register_command(hass, ws_presets)
    websocket_api.async_register_command(hass, ws_preset_save)
    websocket_api.async_register_command(hass, ws_preset_delete)


@callback
def _engine(hass: HomeAssistant) -> Engine | None:
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            return entry.runtime_data
    return None


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_SUBSCRIBE,
        vol.Required("entities"): vol.All([cv.entity_id], vol.Length(max=100)),
    }
)
@callback
def ws_subscribe(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send the programs of some entities, now and after every change."""
    if (engine := _engine(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Integration not loaded")
        return

    @callback
    def send() -> None:
        connection.send_message(
            websocket_api.event_message(
                msg["id"],
                {
                    "programs": {e: engine.describe(e) for e in msg["entities"]},
                    "sun": week_sun_times(hass, dt_util.now().date()),
                },
            )
        )

    connection.subscriptions[msg["id"]] = engine.async_listen(send)
    connection.send_result(msg["id"])
    send()


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_SAVE,
        vol.Required("entity_id"): cv.entity_id,
        vol.Required("program"): dict,
        vol.Required("revision"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_save(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Save the program of an entity, if nobody else changed it meanwhile."""
    if (engine := _engine(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Integration not loaded")
        return
    entity_id = msg["entity_id"]
    if msg["revision"] != engine.revision(entity_id):
        connection.send_error(msg["id"], "changed", "Program changed elsewhere")
        return
    program = msg["program"]
    # A program with nothing in it is not worth keeping.
    if program == {"enabled": True, "always_off": False, "items": []}:
        program = None
    try:
        await engine.async_set_program(entity_id, program)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], engine.describe(entity_id))


@websocket_api.websocket_command({vol.Required("type"): WS_PRESETS})
@callback
def ws_presets(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """List the saved programs."""
    if (engine := _engine(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Integration not loaded")
        return
    connection.send_result(msg["id"], engine.presets.items)


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_PRESET_SAVE,
        vol.Required("name"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Required("scope"): vol.In(["object", "card"]),
        vol.Required("objects"): vol.All([PRESET_OBJECT], vol.Length(min=1, max=100)),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_preset_save(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Keep a program."""
    if (engine := _engine(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Integration not loaded")
        return
    try:
        objects = [
            {
                "entity_id": item["entity_id"],
                "items": validate_program(item["entity_id"], {"items": item["items"]})[
                    "items"
                ],
            }
            for item in msg["objects"]
        ]
        await engine.presets.async_save(msg["name"], msg["scope"], objects)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    except PresetError as err:
        connection.send_error(msg["id"], str(err), "Program not saved")
        return
    connection.send_result(msg["id"], engine.presets.items)


@websocket_api.websocket_command(
    {vol.Required("type"): WS_PRESET_DELETE, vol.Required("preset_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_preset_delete(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Forget a program."""
    if (engine := _engine(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Integration not loaded")
        return
    await engine.presets.async_delete(msg["preset_id"])
    connection.send_result(msg["id"], engine.presets.items)
