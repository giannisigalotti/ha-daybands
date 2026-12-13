"""Day Bands: schedule any Home Assistant object with time bands."""

from __future__ import annotations

import hashlib
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_CORE_CONFIG_UPDATE
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from . import websocket
from .const import CALENDAR_FILE, CALENDAR_URL, DOMAIN, FRONTEND_FILE, FRONTEND_URL
from .engine import Engine, store_of
from .presets import presets_store_of

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type DayBandsConfigEntry = ConfigEntry[Engine]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the WebSocket API and the cards."""
    websocket.async_register(hass)
    integration = await async_get_integration(hass, DOMAIN)
    cards = ((FRONTEND_URL, FRONTEND_FILE), (CALENDAR_URL, CALENDAR_FILE))
    paths = [(url, Path(__file__).parent / "frontend" / name) for url, name in cards]
    await hass.http.async_register_static_paths(
        [StaticPathConfig(url, str(path), cache_headers=False) for url, path in paths]
    )
    for url, path in paths:
        # The file fingerprint makes browsers load a new card after every update.
        digest = await hass.async_add_executor_job(_fingerprint, path)
        add_extra_js_url(hass, f"{url}?v={integration.version}-{digest}")
    return True


def _fingerprint(path: Path) -> str:
    """Short hash of a file."""
    return hashlib.sha256(path.read_bytes()).hexdigest()[:8]


async def async_setup_entry(hass: HomeAssistant, entry: DayBandsConfigEntry) -> bool:
    """Start the engine once Home Assistant has started."""
    engine = Engine(hass)
    await engine.async_load()
    entry.runtime_data = engine
    entry.async_on_unload(engine.async_stop)
    entry.async_on_unload(
        hass.bus.async_listen(EVENT_CORE_CONFIG_UPDATE, engine.async_config_changed)
    )
    entry.async_on_unload(async_at_started(hass, engine.async_start))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: DayBandsConfigEntry) -> bool:
    """Unload (the engine is stopped by its callback)."""
    return True


async def async_remove_entry(hass: HomeAssistant, entry: DayBandsConfigEntry) -> None:
    """Delete the saved programs of an integration that is removed."""
    await store_of(hass).async_remove()
    await presets_store_of(hass).async_remove()
