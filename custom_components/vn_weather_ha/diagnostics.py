"""Diagnostics for support: enough to debug, never the exact coordinates."""

from __future__ import annotations

from homeassistant.core import HomeAssistant

from .const import VERSION
from .frontend import RESOURCE_URL


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry) -> dict:
    coordinator = entry.runtime_data
    data = coordinator.data or {}
    client = coordinator.client
    return {
        "version": VERSION,
        "location_name": entry.title,
        "coordinates_redacted": True,
        # Options contain no secrets (model, intervals, fallback switch).
        "options": dict(entry.options),
        "refresh_minutes": coordinator.refresh_minutes,
        "card_resource": RESOURCE_URL,
        "model": client.model,
        "degraded_open_meteo_query": data.get("degraded_query"),
        "source": data.get("source"),
        "time_zone": data.get("time_zone"),
        "weather_valid_at": data.get("observation_time"),
        "last_successful_fetch": data.get("fetched_at"),
        "stale": data.get("is_stale"),
        "last_update_success": coordinator.last_update_success,
        "current_fields_available": sorted(
            k for k, v in data.get("current", {}).items() if v is not None
        ),
        "hourly_rows": len(data.get("hourly", [])),
        "daily_rows": len(data.get("daily", [])),
        "open_meteo_requests_since_start": client.count_open_meteo,
        "met_requests_since_start": client.count_met,
        "consecutive_failures": coordinator.consecutive_failures,
        "last_error": coordinator.last_error,
    }
