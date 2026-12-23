"""WebSocket commands used by the card."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv, entity_registry as er
from homeassistant.helpers.service import async_get_all_descriptions
from homeassistant.util import dt as dt_util
import voluptuous as vol

from .const import DOMAIN, MAX_DAYS_AHEAD, MAX_GROUP
from .engine import Engine, Refused, User
from .presets import PresetError
from .schedule import MAX_TEMPLATE, check_templates, validate_program, week_sun_times

WS_SUBSCRIBE = f"{DOMAIN}/subscribe"
WS_SAVE = f"{DOMAIN}/save"
WS_AGENDA = f"{DOMAIN}/agenda"
WS_EVENT_SAVE = f"{DOMAIN}/event_save"
WS_EVENT_DELETE = f"{DOMAIN}/event_delete"
WS_SKIP = f"{DOMAIN}/skip"
WS_ITEM_DELETE = f"{DOMAIN}/item_delete"
WS_ALLOWED_SAVE = f"{DOMAIN}/allowed_save"
WS_PRESETS = f"{DOMAIN}/presets"
WS_SCRIPT_FIELDS = f"{DOMAIN}/script_fields"
WS_TEMPLATE_TEST = f"{DOMAIN}/template_test"
WS_PRESET_SAVE = f"{DOMAIN}/preset_save"
WS_PRESET_DELETE = f"{DOMAIN}/preset_delete"
WS_LOOK_SAVE = f"{DOMAIN}/look_save"

PRESET_OBJECT = vol.Schema(
    {vol.Required("entity_id"): cv.entity_id, vol.Required("items"): list}
)


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the commands."""
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_save)
    websocket_api.async_register_command(hass, ws_agenda)
    websocket_api.async_register_command(hass, ws_event_save)
    websocket_api.async_register_command(hass, ws_event_delete)
    websocket_api.async_register_command(hass, ws_skip)
    websocket_api.async_register_command(hass, ws_item_delete)
    websocket_api.async_register_command(hass, ws_allowed_save)
    websocket_api.async_register_command(hass, ws_presets)
    websocket_api.async_register_command(hass, ws_script_fields)
    websocket_api.async_register_command(hass, ws_template_test)
    websocket_api.async_register_command(hass, ws_preset_save)
    websocket_api.async_register_command(hass, ws_preset_delete)
    websocket_api.async_register_command(hass, ws_look_save)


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
        # Also of those who share a program with one that was asked for.
        listed = dict.fromkeys(
            member for e in msg["entities"] for member in engine.members(e)
        )
        connection.send_message(
            websocket_api.event_message(
                msg["id"],
                {
                    "programs": {e: engine.describe(e) for e in listed},
                    "sun": week_sun_times(hass, dt_util.now().date()),
                    "looks": engine.looks,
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
        vol.Optional("entities"): vol.All(
            [cv.entity_id], vol.Length(min=1, max=MAX_GROUP)
        ),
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
        await engine.async_set_program(entity_id, program, msg.get("entities"))
    except vol.Invalid as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], engine.describe(entity_id))


def _user(connection: websocket_api.ActiveConnection) -> User:
    user = connection.user
    return User(user.id, user.name or "", user.is_admin)


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_AGENDA,
        vol.Optional("days", default=14): vol.All(
            int, vol.Range(min=1, max=MAX_DAYS_AHEAD + 31)
        ),
    }
)
@callback
def ws_agenda(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send what happens from today on, now and after every change."""
    if (engine := _engine(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Integration not loaded")
        return
    user = _user(connection)

    @callback
    def send() -> None:
        connection.send_message(
            websocket_api.event_message(
                msg["id"],
                {
                    "occurrences": engine.agenda(msg["days"]),
                    "allowed": engine.allowed,
                    "looks": engine.looks,
                    "user": {"id": user.id, "admin": user.admin},
                },
            )
        )

    connection.subscriptions[msg["id"]] = engine.async_listen(send)
    connection.send_result(msg["id"])
    send()


async def _change(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    action: Callable[[Engine, User], Awaitable[Any]],
) -> None:
    """Run a change of the engine, turning refusals into errors."""
    if (engine := _engine(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Integration not loaded")
        return
    try:
        result = await action(engine, _user(connection))
    except vol.Invalid as err:
        connection.send_error(msg["id"], "invalid", str(err))
    except Refused as err:
        connection.send_error(msg["id"], str(err), "Not allowed")
    else:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_EVENT_SAVE,
        vol.Required("event"): dict,
        vol.Optional("event_id"): str,
    }
)
@websocket_api.async_response
async def ws_event_save(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Add or change a one-off event; the engine checks who may."""
    await _change(
        hass,
        connection,
        msg,
        lambda engine, user: engine.async_save_event(
            msg["event"], user, msg.get("event_id")
        ),
    )


@websocket_api.websocket_command(
    {vol.Required("type"): WS_EVENT_DELETE, vol.Required("event_id"): str}
)
@websocket_api.async_response
async def ws_event_delete(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Delete a one-off event; the engine checks who may."""
    await _change(
        hass,
        connection,
        msg,
        lambda engine, user: engine.async_delete_event(msg["event_id"], user),
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_SKIP,
        vol.Required("entity_id"): cv.entity_id,
        vol.Required("key"): str,
        vol.Required("skipped"): bool,
    }
)
@websocket_api.async_response
async def ws_skip(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Skip one occurrence, or put it back. Every user may."""
    await _change(
        hass,
        connection,
        msg,
        lambda engine, user: engine.async_skip(
            msg["entity_id"], msg["key"], msg["skipped"], user
        ),
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_ITEM_DELETE,
        vol.Required("entity_id"): cv.entity_id,
        vol.Required("key"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_item_delete(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Delete an item of a weekly program, chosen by one of its occurrences."""
    await _change(
        hass,
        connection,
        msg,
        lambda engine, user: engine.async_delete_item(
            msg["entity_id"], msg["key"], user
        ),
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_ALLOWED_SAVE,
        vol.Required("allowed"): {cv.entity_id: vol.All(int, vol.Range(0, 1440))},
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_allowed_save(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Choose where everybody may add events."""
    await _change(
        hass,
        connection,
        msg,
        lambda engine, user: engine.async_set_allowed(msg["allowed"]),
    )


@websocket_api.websocket_command(
    {vol.Required("type"): WS_SCRIPT_FIELDS, vol.Required("entity_id"): cv.entity_id}
)
@websocket_api.async_response
async def ws_script_fields(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send the values a script asks for, as it describes them."""
    entity_id = msg["entity_id"]
    entry = er.async_get(hass).async_get(entity_id)
    if not entity_id.startswith("script.") or entry is None or not entry.unique_id:
        connection.send_result(msg["id"], {})
        return
    # The service of a script is named after its key, not after its entity.
    descriptions = await async_get_all_descriptions(hass)
    fields = descriptions.get("script", {}).get(entry.unique_id, {}).get("fields", {})
    wanted = ("name", "description", "required", "default", "example", "selector")
    connection.send_result(
        msg["id"],
        {
            name: {key: field[key] for key in wanted if key in field}
            for name, field in fields.items()
            if isinstance(field, dict)
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_TEMPLATE_TEST,
        vol.Required("template"): vol.All(str, vol.Length(min=1, max=MAX_TEMPLATE)),
    }
)
@websocket_api.require_admin
@callback
def ws_template_test(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Say what a condition template gives now, or what is wrong with it."""
    if (engine := _engine(hass)) is None:
        connection.send_error(msg["id"], "not_loaded", "Integration not loaded")
        return
    try:
        check_templates(hass, [{"only_if": {"template": msg["template"]}}])
    except vol.Invalid as err:
        connection.send_result(msg["id"], {"result": None, "error": str(err)})
        return
    result, error = engine.template_value(msg["template"])
    connection.send_result(msg["id"], {"result": result, "error": error})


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
        for saved in objects:
            check_templates(hass, saved["items"])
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


@websocket_api.websocket_command(
    {
        vol.Required("type"): WS_LOOK_SAVE,
        vol.Required("entity_id"): cv.entity_id,
        vol.Required("look"): dict,
        vol.Optional("only_new", default=False): bool,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_look_save(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Choose the name, icon and colour of an object for every card."""
    await _change(
        hass,
        connection,
        msg,
        lambda engine, user: engine.async_set_look(
            msg["entity_id"], msg["look"], msg["only_new"]
        ),
    )
