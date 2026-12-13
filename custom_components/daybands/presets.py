"""Named programs kept in Home Assistant, to be given to entities later.

A program of scope "object" has the items of one entity and can be used on any
entity of the same kind; one of scope "card" remembers several entities, each
with its own items.
"""

from __future__ import annotations

from typing import Any
import uuid

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import STORAGE_KEY, STORAGE_VERSION

MAX_PRESETS = 100


class PresetError(Exception):
    """The program cannot be kept; the message is a code for the card."""


def presets_store_of(hass: HomeAssistant) -> Store[dict[str, Any]]:
    """Return the file of the saved programs."""
    return Store(hass, STORAGE_VERSION, f"{STORAGE_KEY}.presets")


class Presets:
    """The saved programs."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Prepare the empty list."""
        self._store = presets_store_of(hass)
        self.items: list[dict[str, Any]] = []

    async def async_load(self) -> None:
        """Read the file."""
        data = await self._store.async_load()
        self.items = data["presets"] if data else []

    async def async_save(
        self, name: str, scope: str, objects: list[dict[str, Any]]
    ) -> None:
        """Keep a program; one with the same name and scope is replaced."""
        if not (name := name.strip()):
            raise PresetError("invalid")
        previous = next(
            (
                preset
                for preset in self.items
                if preset["scope"] == scope
                and preset["name"].casefold() == name.casefold()
            ),
            None,
        )
        if previous is None and len(self.items) >= MAX_PRESETS:
            raise PresetError("too_many")
        preset = {
            "id": previous["id"] if previous else uuid.uuid4().hex,
            "name": name,
            "scope": scope,
            "objects": objects,
        }
        others = [item for item in self.items if item is not previous]
        self.items = sorted([*others, preset], key=lambda item: item["name"].casefold())
        await self._async_write()

    async def async_delete(self, preset_id: str) -> None:
        """Forget a program."""
        self.items = [item for item in self.items if item["id"] != preset_id]
        await self._async_write()

    async def _async_write(self) -> None:
        await self._store.async_save({"presets": self.items})
