"""Shared fixtures: a fake house and a clock under control."""

from datetime import datetime, timedelta

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.daybands.engine import Engine


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    """Allow the integration under test."""
    return


class House:
    """Fake devices, engines and the clock."""

    def __init__(self, hass: HomeAssistant, freezer) -> None:
        """Register the fake services."""
        self.hass = hass
        self.freezer = freezer
        self.calls: list[str] = []
        # What the scripts were given, in the order they were run.
        self.given: list[dict] = []
        self.broken: set[str] = set()
        self.engine: Engine | None = None
        for domain, on, off in (
            ("switch", "turn_on", "turn_off"),
            ("light", "turn_on", "turn_off"),
            ("valve", "open_valve", "close_valve"),
            ("script", "turn_on", "turn_off"),
            ("scene", "turn_on", "turn_off"),
        ):
            for service in (on, off):
                hass.services.async_register(domain, service, self._service)
        for service in ("turn_on", "turn_off", "set_temperature", "set_hvac_mode"):
            hass.services.async_register("climate", service, self._climate)

    async def _climate(self, call: ServiceCall) -> None:
        """A thermostat: its state is the mode, the temperature an attribute."""
        entity_id = call.data["entity_id"]
        given = " ".join(
            str(call.data[k]) for k in ("hvac_mode", "temperature") if k in call.data
        )
        self.calls.append(f"{call.service} {entity_id} {given}".strip())
        if entity_id in self.broken:
            return
        old = self.hass.states.get(entity_id)
        mode = old.state if old else "off"
        temperature = old.attributes.get("temperature") if old else None
        if call.service == "turn_off":
            mode = "off"
        elif call.service == "turn_on":
            mode = "heat" if mode == "off" else mode
        else:
            mode = call.data.get("hvac_mode", "heat" if mode == "off" else mode)
            temperature = call.data.get("temperature", temperature)
        attributes = dict(old.attributes) if old else {}
        self.hass.states.async_set(
            entity_id, mode, {**attributes, "temperature": temperature}
        )

    async def _service(self, call: ServiceCall) -> None:
        entity_id = call.data["entity_id"]
        self.calls.append(f"{call.service} {entity_id}")
        if "variables" in call.data:
            self.given.append(call.data["variables"])
        if entity_id in self.broken or call.domain in ("script", "scene"):
            return
        states = {
            "turn_on": "on",
            "turn_off": "off",
            "open_valve": "open",
            "close_valve": "closed",
        }
        self.hass.states.async_set(entity_id, states[call.service])

    def take(self) -> list[str]:
        """Commands sent since the last time."""
        calls, self.calls = self.calls, []
        return calls

    async def set(
        self, entity_id: str, state: str, attributes: dict | None = None
    ) -> None:
        """Someone, or the device itself, changes a state."""
        self.hass.states.async_set(entity_id, state, attributes)
        await self.hass.async_block_till_done()

    def clock(self, when: str) -> datetime:
        """A local moment, as "2026-03-29 10:00"."""
        return datetime.fromisoformat(when).replace(
            tzinfo=dt_util.get_default_time_zone()
        )

    async def goto(self, when: str) -> None:
        """Let the time pass up to a moment, one minute at a time."""
        target = dt_util.as_utc(self.clock(when))
        while (now := dt_util.utcnow()) < target:
            self.freezer.move_to(min(target, now + timedelta(minutes=1)))
            async_fire_time_changed(self.hass)
            await self.hass.async_block_till_done()

    async def start(self) -> Engine:
        """Start Home Assistant's engine."""
        self.engine = Engine(self.hass)
        await self.engine.async_load()
        await self.engine.async_start()
        await self.hass.async_block_till_done()
        return self.engine

    def stop(self) -> None:
        """Stop Home Assistant: time passes without the engine."""
        self.engine.async_stop()

    def sleep_until(self, when: str) -> None:
        """Jump ahead while nothing is running."""
        self.freezer.move_to(self.clock(when))

    async def program(self, entity_id: str, *items: dict, **options) -> None:
        """Save a program."""
        await self.engine.async_set_program(
            entity_id, {"items": list(items), **options}
        )
        await self.hass.async_block_till_done()


def band(start: str, duration: int, days: str = "1111111") -> dict:
    """A band starting at "HH:MM"."""
    hours, minutes = start.split(":")
    return {
        "kind": "band",
        "mode": "time",
        "start": int(hours) * 60 + int(minutes),
        "duration": duration,
        "days": [d == "1" for d in days],
    }


def run(start: str, days: str = "1111111") -> dict:
    """A run at "HH:MM"."""
    return {**band(start, 0, days), "kind": "run"}


@pytest.fixture
async def house(hass: HomeAssistant, freezer):
    """A house in Rome on Sunday 2026-12-13 at 08:00, with a lamp that is off."""
    await hass.config.async_set_time_zone("Europe/Rome")
    hass.config.latitude = 45.67
    hass.config.longitude = 12.24
    hass.config.language = "it"
    house = House(hass, freezer)
    house.sleep_until("2026-12-13 08:00")
    hass.states.async_set("switch.lamp", "off")
    yield house
    if house.engine:
        house.stop()
