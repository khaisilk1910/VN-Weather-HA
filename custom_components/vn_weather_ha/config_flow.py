"""UI configuration with standard Home Assistant selectors.

The location is picked on a map (LocationSelector) instead of typing raw
latitude/longitude, options use select/boolean/number selectors, and an
existing entry can be reconfigured (name + location) without deleting it.
Stored entry data keeps the original keys (location_name/latitude/longitude)
so entries created by older versions keep working unchanged. No network call
is made in any flow, so adding a location never waits on a provider.
"""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.const import CONF_LATITUDE, CONF_LOCATION, CONF_LONGITUDE
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    CONF_DAYS,
    CONF_FALLBACK,
    CONF_LOCATION_NAME,
    CONF_MODEL,
    CONF_REFRESH,
    CONF_STALE,
    DEFAULT_DAYS,
    DEFAULT_MODEL,
    DEFAULT_REFRESH,
    DEFAULT_STALE,
    DOMAIN,
    MODELS,
)


def _location_schema(name: str, latitude: float, longitude: float) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(CONF_LOCATION_NAME, default=name): selector.TextSelector(
                selector.TextSelectorConfig(
                    type=selector.TextSelectorType.TEXT, autocomplete="off"
                )
            ),
            vol.Required(
                CONF_LOCATION,
                default={CONF_LATITUDE: latitude, CONF_LONGITUDE: longitude},
            ): selector.LocationSelector(
                selector.LocationSelectorConfig(radius=False)
            ),
        }
    )


def _entry_data(user_input: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    """Validate flow input and return (title, stored entry data)."""
    name = str(user_input.get(CONF_LOCATION_NAME) or "").strip() or "My Home"
    location = user_input.get(CONF_LOCATION) or {}
    # Accept the pre-selector shape too, so a half-finished old flow or a
    # programmatic caller with latitude/longitude keys still works.
    latitude = float(location.get(CONF_LATITUDE, user_input.get(CONF_LATITUDE)))
    longitude = float(location.get(CONF_LONGITUDE, user_input.get(CONF_LONGITUDE)))
    if not -90 <= latitude <= 90 or not -180 <= longitude <= 180:
        raise ValueError("coordinates out of range")
    return name, {
        CONF_LOCATION_NAME: name,
        CONF_LATITUDE: round(latitude, 5),
        CONF_LONGITUDE: round(longitude, 5),
    }


def _unique_id(data: dict[str, Any]) -> str:
    return f"{data[CONF_LATITUDE]:.5f},{data[CONF_LONGITUDE]:.5f}"


class VNWeatherConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            try:
                title, data = _entry_data(user_input)
            except (TypeError, ValueError):
                errors["base"] = "invalid_location"
            else:
                await self.async_set_unique_id(_unique_id(data))
                self._abort_if_unique_id_configured()
                return self.async_create_entry(title=title, data=data)
        return self.async_show_form(
            step_id="user",
            data_schema=_location_schema(
                "My Home",
                round(self.hass.config.latitude, 5),
                round(self.hass.config.longitude, 5),
            ),
            errors=errors,
        )

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        entry = self._get_reconfigure_entry()
        errors: dict[str, str] = {}
        if user_input is not None:
            try:
                title, data = _entry_data(user_input)
            except (TypeError, ValueError):
                errors["base"] = "invalid_location"
            else:
                await self.async_set_unique_id(_unique_id(data))
                self._abort_if_unique_id_mismatch()
                return self.async_update_reload_and_abort(
                    entry, title=title, data={**entry.data, **data}
                )
        return self.async_show_form(
            step_id="reconfigure",
            data_schema=_location_schema(
                entry.data.get(CONF_LOCATION_NAME, entry.title),
                entry.data[CONF_LATITUDE],
                entry.data[CONF_LONGITUDE],
            ),
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry) -> VNWeatherOptionsFlow:
        return VNWeatherOptionsFlow()


class VNWeatherOptionsFlow(OptionsFlow):
    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            # Number selectors return floats; store the ints the rest of the
            # integration (and older entries) expect.
            return self.async_create_entry(
                title="",
                data={
                    CONF_MODEL: user_input[CONF_MODEL],
                    CONF_FALLBACK: bool(user_input[CONF_FALLBACK]),
                    CONF_DAYS: int(user_input[CONF_DAYS]),
                    CONF_REFRESH: int(user_input[CONF_REFRESH]),
                    CONF_STALE: int(user_input[CONF_STALE]),
                },
            )
        options = self.config_entry.options
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Required(
                        CONF_MODEL,
                        default=options.get(CONF_MODEL, DEFAULT_MODEL),
                    ): selector.SelectSelector(
                        selector.SelectSelectorConfig(
                            options=[
                                selector.SelectOptionDict(value=value, label=label)
                                for value, label in MODELS.items()
                            ],
                            mode=selector.SelectSelectorMode.DROPDOWN,
                        )
                    ),
                    vol.Required(
                        CONF_FALLBACK, default=options.get(CONF_FALLBACK, True)
                    ): selector.BooleanSelector(),
                    vol.Required(
                        CONF_DAYS, default=options.get(CONF_DAYS, DEFAULT_DAYS)
                    ): selector.NumberSelector(
                        selector.NumberSelectorConfig(
                            min=10,
                            max=15,
                            step=1,
                            mode=selector.NumberSelectorMode.BOX,
                            unit_of_measurement="d",
                        )
                    ),
                    vol.Required(
                        CONF_REFRESH,
                        default=options.get(CONF_REFRESH, DEFAULT_REFRESH),
                    ): selector.NumberSelector(
                        selector.NumberSelectorConfig(
                            min=15,
                            max=120,
                            step=5,
                            mode=selector.NumberSelectorMode.BOX,
                            unit_of_measurement="min",
                        )
                    ),
                    vol.Required(
                        CONF_STALE, default=options.get(CONF_STALE, DEFAULT_STALE)
                    ): selector.NumberSelector(
                        selector.NumberSelectorConfig(
                            min=0,
                            max=24,
                            step=1,
                            mode=selector.NumberSelectorMode.BOX,
                            unit_of_measurement="h",
                        )
                    ),
                }
            ),
        )
