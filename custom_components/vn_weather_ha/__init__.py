"""VN Weather HA - Open-Meteo free cloud with optional MET Norway fallback.

Startup contract: setup never waits for the network. Entities are declared
first, the card resource is registered and the first weather fetch runs as
background tasks, so a slow or unreachable provider cannot delay Home
Assistant startup. Restored cache (when still fresh enough) is published
before the first fetch completes.
"""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import WeatherClient
from .const import CONF_DAYS, CONF_MODEL, DEFAULT_DAYS, DEFAULT_MODEL, DOMAIN, PLATFORMS
from .coordinator import VNWeatherCoordinator
from .frontend import async_register_frontend

_LOGGER = logging.getLogger(__name__)

type VNWeatherConfigEntry = ConfigEntry[VNWeatherCoordinator]


async def async_setup(hass: HomeAssistant, config: dict[str, Any]) -> bool:
    """Register the bundled card early, without blocking startup.

    Running this at integration level (not only per config entry) means the
    card is in the dashboard picker as soon as the integration is installed,
    even before the first location is added.
    """
    hass.async_create_background_task(
        async_register_frontend(hass), f"{DOMAIN}_card", eager_start=False
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: VNWeatherConfigEntry) -> bool:
    """Declare entities before any internet calls to protect HA startup."""
    client = WeatherClient(
        async_get_clientsession(hass),
        entry.data[CONF_LATITUDE],
        entry.data[CONF_LONGITUDE],
        entry.options.get(CONF_MODEL, DEFAULT_MODEL),
        # Card offers up to 10 forecast slots; never fetch fewer days
        # than that or slots 8-10 would silently stay empty.
        max(10, int(entry.options.get(CONF_DAYS, DEFAULT_DAYS))),
    )
    coordinator = VNWeatherCoordinator(hass, entry, client)
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_on_unload(entry.add_update_listener(_async_entry_updated))
    # Idempotent; also covers the case where Lovelace only became ready later.
    entry.async_create_background_task(
        hass, async_register_frontend(hass), f"{DOMAIN}_card_{entry.entry_id}",
        eager_start=False,
    )
    entry.async_create_background_task(
        hass, coordinator.async_bootstrap(), f"{DOMAIN}_initial_{entry.entry_id}",
        eager_start=False,
    )
    _LOGGER.debug(
        "VN Weather [%s] setup complete, network refresh deferred", entry.title
    )
    return True


async def _async_entry_updated(hass: HomeAssistant, entry: VNWeatherConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: VNWeatherConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
