"""Setup of Day Bands: there is nothing to ask."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN


class DayBandsConfigFlow(ConfigFlow, domain=DOMAIN):
    """Add the integration after a confirmation."""

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Confirm."""
        if user_input is None:
            return self.async_show_form(step_id="user")
        return self.async_create_entry(title="Day Bands", data={})
