"""Serve the bundled dashboard card and register it as a Lovelace resource.

Registration is idempotent and never blocks config-entry setup or HA startup:
callers schedule it as a background task. In storage resource mode exactly one
``module`` resource is kept, upgraded to the current version URL and any
duplicates left by older installs are removed, so the card shows up in the
dashboard card picker without a manual resource step. In YAML resource mode
the resource list belongs to the user and is never modified; the exact URL to
add is logged instead.

If Lovelace is not ready yet (early startup), registration retries once when
Home Assistant has finished starting instead of silently giving up.
"""

from __future__ import annotations

import asyncio
import logging
from pathlib import Path

from homeassistant.components.http import StaticPathConfig
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import HomeAssistant, callback

from ..const import DOMAIN, VERSION

_LOGGER = logging.getLogger(__name__)
CARD_URL = f"/{DOMAIN}/vn-weather-ha-card.js"
RESOURCE_URL = f"{CARD_URL}?v={VERSION}"
_STATE_KEY = f"{DOMAIN}_frontend"


async def async_register_frontend(hass: HomeAssistant) -> None:
    """Register once even if the user configures multiple weather locations."""
    state = hass.data.setdefault(_STATE_KEY, {"lock": asyncio.Lock()})
    async with state["lock"]:
        if not state.get("static_registered"):
            try:
                await hass.http.async_register_static_paths(
                    [
                        # The URL carries ?v=<version>, so browsers may cache
                        # it; a new release changes the URL and busts the cache.
                        StaticPathConfig(
                            CARD_URL,
                            Path(__file__).parent / "vn-weather-ha-card.js",
                            True,
                        ),
                    ]
                )
            except (OSError, RuntimeError, ValueError) as exc:
                _LOGGER.warning("VN Weather card static path unavailable: %s", exc)
                return
            state["static_registered"] = True

        lovelace = hass.data.get("lovelace")
        resources = getattr(lovelace, "resources", None)
        if resources is None:
            _schedule_retry(hass, state)
            return
        # YAML resource lists must never be modified by integrations.
        if not callable(getattr(resources, "async_create_item", None)):
            if not state.get("yaml_logged"):
                state["yaml_logged"] = True
                _LOGGER.info(
                    "VN Weather card: YAML resource mode; add this module resource "
                    "manually so the card appears in the picker: %s",
                    RESOURCE_URL,
                )
            return
        try:
            # HA resource storage is lazy-loaded; reading/updating BEFORE
            # async_load could overwrite existing dashboard resource entries.
            if not getattr(resources, "loaded", False):
                await resources.async_load()
            existing = [
                item
                for item in resources.async_items()
                if str(item.get("url", "")).split("?", 1)[0] == CARD_URL
            ]
            if existing:
                keep, duplicates = existing[0], existing[1:]
                if keep.get("url") != RESOURCE_URL or keep.get("res_type") != "module":
                    await resources.async_update_item(
                        keep["id"], {"url": RESOURCE_URL, "res_type": "module"}
                    )
                    _LOGGER.info("VN Weather card resource upgraded to v%s", VERSION)
                delete = getattr(resources, "async_delete_item", None)
                if duplicates and callable(delete):
                    for item in duplicates:
                        await delete(item["id"])
                    _LOGGER.info(
                        "VN Weather card: removed %d duplicate resource(s)",
                        len(duplicates),
                    )
            else:
                await resources.async_create_item(
                    {"url": RESOURCE_URL, "res_type": "module"}
                )
                _LOGGER.info("VN Weather card v%s resource registered", VERSION)
        except (AttributeError, RuntimeError, TypeError, ValueError, OSError) as exc:
            _LOGGER.warning(
                "VN Weather card auto-registration failed (%s). "
                "Add this module resource manually: %s",
                exc,
                RESOURCE_URL,
            )


def _schedule_retry(hass: HomeAssistant, state: dict) -> None:
    """Retry once after startup when Lovelace was not ready yet."""
    if getattr(hass, "is_running", False):
        # Startup already finished and Lovelace is absent/disabled.
        if not state.get("yaml_logged"):
            state["yaml_logged"] = True
            _LOGGER.info(
                "VN Weather card: Lovelace unavailable; add this module resource "
                "manually so the card appears in the picker: %s",
                RESOURCE_URL,
            )
        return
    if state.get("retry_scheduled"):
        return
    state["retry_scheduled"] = True
    _LOGGER.debug("VN Weather card: Lovelace not ready yet; retrying after startup")

    @callback
    def _retry(_event) -> None:
        state["retry_scheduled"] = False
        hass.async_create_background_task(
            async_register_frontend(hass), f"{DOMAIN}_card_retry", eager_start=False
        )

    hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, _retry)
