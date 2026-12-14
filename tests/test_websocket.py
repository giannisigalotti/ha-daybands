"""The commands used by the card."""

from datetime import timedelta

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

from custom_components.daybands.const import CALENDAR_URL, DOMAIN, FRONTEND_URL

from .conftest import band


async def test_subscribe(hass: HomeAssistant, hass_ws_client, hass_client) -> None:
    await hass.config.async_set_time_zone("Europe/Rome")
    hass.config.latitude, hass.config.longitude = 45.67, 12.24
    # The real clock: the login of the test client does not stand a frozen one.
    assert await async_setup_component(
        hass, "input_boolean", {"input_boolean": {"test": None}}
    )
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": "user"}
    )
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    engine = result["result"].runtime_data
    await hass.async_block_till_done()

    assert (await (await hass_client()).get(CALENDAR_URL)).status == 200
    response = await (await hass_client()).get(FRONTEND_URL)
    assert response.status == 200
    assert "daybands-card" in await response.text()

    client = await hass_ws_client(hass)
    entity_id = "input_boolean.test"
    await client.send_json_auto_id(
        {"type": "daybands/subscribe", "entities": [entity_id]}
    )
    assert (await client.receive_json())["success"]
    event = (await client.receive_json())["event"]
    event["programs"][entity_id].pop("revision")
    assert event["programs"][entity_id] == {
        "enabled": True,
        "always_off": False,
        "items": [],
        "status": None,
        "resumes": None,
        "skipped": None,
    }
    assert len(event["sun"]) == 7
    assert 16 * 60 < event["sun"][6]["sunset"] < 24 * 60

    async def program() -> dict:
        return (await client.receive_json())["event"]["programs"][entity_id]

    # A band that starts now.
    start = dt_util.now().replace(second=0, microsecond=0)
    await engine.async_set_program(
        entity_id, {"items": [band(start.strftime("%H:%M"), 30)]}
    )
    assert (await program())["items"][0]["duration"] == 30
    await hass.async_block_till_done()

    # Switched off by hand: the card is told, and when it will resume.
    await hass.services.async_call(
        "input_boolean", "turn_off", {"entity_id": entity_id}, blocking=True
    )
    changed = await program()
    while changed["status"] != "hand":
        changed = await program()
    assert dt_util.parse_datetime(changed["resumes"]) - start in (
        timedelta(hours=23),
        timedelta(hours=24),
        timedelta(hours=25),
    )


async def test_save(hass: HomeAssistant, hass_ws_client) -> None:
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": "user"}
    )
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    engine = result["result"].runtime_data
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)

    async def save(revision: str, **program) -> dict:
        await client.send_json_auto_id(
            {
                "type": "daybands/save",
                "entity_id": "light.a",
                "program": {
                    "enabled": True,
                    "always_off": False,
                    "items": [],
                    **program,
                },
                "revision": revision,
            }
        )
        return await client.receive_json()

    empty = engine.revision("light.a")
    saved = await save(empty, items=[band("09:00", 30)])
    assert saved["success"]
    assert saved["result"]["revision"] != empty

    assert (await save(empty))["error"]["code"] == "changed"
    revision = saved["result"]["revision"]
    wrong = await save(revision, items=[band("09:00", 0)])
    assert wrong["error"]["code"] == "invalid"
    assert engine.programs["light.a"]["items"][0]["duration"] == 30

    # Nothing left in it: the program is deleted.
    assert (await save(revision))["success"]
    assert engine.programs == {}


async def test_only_administrators_save(
    hass: HomeAssistant, hass_ws_client, hass_read_only_access_token
) -> None:
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": "user"}
    )
    await hass.config_entries.flow.async_configure(result["flow_id"], {})
    await hass.async_block_till_done()
    client = await hass_ws_client(hass, hass_read_only_access_token)
    await client.send_json_auto_id(
        {"type": "daybands/save", "entity_id": "light.a", "program": {}, "revision": ""}
    )
    assert (await client.receive_json())["error"]["code"] == "unauthorized"


async def test_saved_programs(
    hass: HomeAssistant, hass_ws_client, hass_storage, hass_read_only_access_token
) -> None:
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": "user"}
    )
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)

    async def call(**message) -> dict:
        await client.send_json_auto_id(message)
        return await client.receive_json()

    async def save(name: str, *objects: dict, scope: str = "object") -> dict:
        return await call(
            type="daybands/preset_save",
            name=name,
            scope=scope,
            objects=list(objects),
        )

    lamp = {"entity_id": "light.a", "items": [band("09:00", 30)]}
    first = (await save("Summer", lamp))["result"]
    # The same name replaces the program.
    second = (await save(" summer ", lamp))["result"]
    assert [p["id"] for p in second] == [first[0]["id"]]
    assert (await save("Card", lamp, scope="card"))["success"]
    script = {"entity_id": "script.a", "items": [band("09:00", 30)]}
    assert (await save("Wrong", script))["error"]["code"] == "invalid"
    assert (await save("  ", lamp))["error"]["code"] == "invalid"
    assert len((await call(type="daybands/presets"))["result"]) == 2
    left = (await call(type="daybands/preset_delete", preset_id=first[0]["id"]))[
        "result"
    ]
    assert [p["name"] for p in left] == ["Card"]

    reader = await hass_ws_client(hass, hass_read_only_access_token)
    await reader.send_json_auto_id(
        {"type": "daybands/preset_delete", "preset_id": left[0]["id"]}
    )
    assert (await reader.receive_json())["error"]["code"] == "unauthorized"

    assert f"{DOMAIN}.presets" in hass_storage
    await hass.config_entries.async_remove(result["result"].entry_id)
    await hass.async_block_till_done()
    assert f"{DOMAIN}.presets" not in hass_storage


async def test_agenda_for_everybody(
    hass: HomeAssistant, hass_ws_client, hass_read_only_access_token
) -> None:
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": "user"}
    )
    await hass.config_entries.flow.async_configure(result["flow_id"], {})
    await hass.async_block_till_done()
    reader = await hass_ws_client(hass, hass_read_only_access_token)

    async def call(client, **message) -> dict:
        await client.send_json_auto_id(message)
        return await client.receive_json()

    tomorrow = (dt_util.now() + timedelta(days=1)).date().isoformat()
    event = {
        "entity_id": "light.a",
        "date": tomorrow,
        "mode": "time",
        "start": 600,
        "duration": 10,
    }
    refused = await call(reader, type="daybands/event_save", event=event)
    assert refused["error"]["code"] == "not_allowed"
    no = await call(reader, type="daybands/allowed_save", allowed={"light.a": 60})
    assert no["error"]["code"] == "unauthorized"
    admin = await hass_ws_client(hass)
    allow = {"light.a": 60}
    assert (await call(admin, type="daybands/allowed_save", allowed=allow))["success"]
    saved = await call(reader, type="daybands/event_save", event=event)
    assert saved["success"]

    assert (await call(reader, type="daybands/agenda"))["success"]
    agenda = (await reader.receive_json())["event"]
    assert agenda["allowed"] == allow
    assert not agenda["user"]["admin"]
    (only,) = agenda["occurrences"]
    assert only["event_id"] == saved["result"]
    await call(
        admin,
        type="daybands/skip",
        entity_id="light.a",
        key=only["key"],
        skipped=True,
    )
    agenda = (await reader.receive_json())["event"]
    assert agenda["occurrences"][0]["skipped_by"]


async def test_shared_program(hass: HomeAssistant, hass_ws_client) -> None:
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": "user"}
    )
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    engine = result["result"].runtime_data
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)

    await client.send_json_auto_id(
        {
            "type": "daybands/save",
            "entity_id": "light.a",
            "entities": ["light.a", "light.b"],
            "program": {"enabled": True, "items": [band("09:00", 30)]},
            "revision": engine.revision("light.a"),
        }
    )
    assert (await client.receive_json())["result"]["members"] == ["light.a", "light.b"]

    # Who shares it comes along, also when not asked for.
    await client.send_json_auto_id(
        {"type": "daybands/subscribe", "entities": ["light.b"]}
    )
    assert (await client.receive_json())["success"]
    programs = (await client.receive_json())["event"]["programs"]
    assert set(programs) == {"light.a", "light.b"}
