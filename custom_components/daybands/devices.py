"""What switching on and off means for each kind of entity.

The engine thinks in bands: something is on during a band and off outside of
it. Here is how that is read from a state and turned into a service call, one
domain at a time.
"""

from __future__ import annotations

from typing import Any

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import State, split_entity_id

# domain, service, entity_id, and the rest of the service data
type Call = tuple[str, str, str, dict[str, Any] | None]


def is_on(state: State | None) -> bool | None:
    """On, off, or None when it cannot be told."""
    if state is None or state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
        return None
    if state.domain == "valve":
        return state.state in ("open", "opening")
    if state.domain == "climate":
        # The state of a thermostat is its HVAC mode.
        return state.state != "off"
    return state.state == "on"


def switch(entity_id: str, on: bool) -> Call:
    """Service that switches an entity on or off."""
    domain = split_entity_id(entity_id)[0]
    if domain == "valve":
        return domain, "open_valve" if on else "close_valve", entity_id, None
    return domain, "turn_on" if on else "turn_off", entity_id, None


def set_to(entity_id: str, target: dict[str, Any]) -> Call:
    """Service that brings a thermostat to a mode and a temperature."""
    if "temperature" in target:
        return "climate", "set_temperature", entity_id, dict(target)
    if "hvac_mode" in target:
        return "climate", "set_hvac_mode", entity_id, {"hvac_mode": target["hvac_mode"]}
    return switch(entity_id, True)


def run(entity_id: str, variables: dict[str, Any] | None) -> Call:
    """Service that runs a script or a scene."""
    data = {"variables": variables} if variables else None
    return split_entity_id(entity_id)[0], "turn_on", entity_id, data
