import asyncio
import re
import time
from datetime import datetime, date
import httpx
from fastapi import HTTPException

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"

USER_AGENT = {"User-Agent": "WeatherIntelApp/1.0 (https://weather-app-pm-accelerator-bt1z.onrender.com)"}

# Lightweight in-memory TTL caches to avoid shared-IP rate limits on Render
_GEO_CACHE: dict[str, tuple[float, dict]] = {}
_WEATHER_CACHE: dict[tuple[float, float], tuple[float, dict]] = {}
GEO_TTL = 86400     # 24 hours for city/coordinate lookups
WEATHER_TTL = 600   # 10 minutes for live & 5-day forecast data


def validate_dates(start_str: str, end_str: str):
    try:
        start = datetime.strptime(start_str, "%Y-%m-%d").date()
        end = datetime.strptime(end_str, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Dates must be in YYYY-MM-DD format.")
    if start > end:
        raise HTTPException(status_code=400, detail="Start date cannot be after end date.")
    if (end - start).days > 31:
        raise HTTPException(status_code=400, detail="Date range cannot exceed 31 days.")
    return start, end


async def resolve_location(query: str):
    q = query.strip()
    if not q:
        raise HTTPException(status_code=400, detail="Location cannot be empty.")

    cache_key = q.lower()
    now = time.monotonic()
    if cache_key in _GEO_CACHE:
        ts, cached_loc = _GEO_CACHE[cache_key]
        if now - ts < GEO_TTL:
            return cached_loc

    # 1. Direct GPS Coordinates ("lat, lon") -> Reverse Geocode
    coord_match = re.match(r"^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$", q)
    if coord_match:
        lat, lon = float(coord_match.group(1)), float(coord_match.group(2))
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            raise HTTPException(status_code=400, detail="Invalid GPS coordinates.")
        try:
            async with httpx.AsyncClient(timeout=8, headers=USER_AGENT) as client:
                rev = await client.get(
                    NOMINATIM_REVERSE_URL,
                    params={
                        "lat": lat,
                        "lon": lon,
                        "format": "jsonv2",
                        "zoom": 14,
                        "accept-language": "en",
                    },
                )
                if rev.status_code == 200:
                    addr = rev.json().get("address", {})
                    place = (
                        addr.get("town")
                        or addr.get("city")
                        or addr.get("village")
                        or addr.get("suburb")
                        or addr.get("state_district")
                        or addr.get("state")
                    )
                    state = addr.get("state")
                    country = addr.get("country")
                    parts = []
                    for p in [place, state, country]:
                        if p and p not in parts:
                            parts.append(p)
                    if parts:
                        label = ", ".join(parts)
                        result = {"name": f"{label} ({lat:.2f}°, {lon:.2f}°)", "lat": lat, "lon": lon}
                        _GEO_CACHE[cache_key] = (now, result)
                        return result
        except httpx.HTTPError:
            pass
        result = {"name": f"Coordinates ({lat:.4f}°, {lon:.4f}°)", "lat": lat, "lon": lon}
        _GEO_CACHE[cache_key] = (now, result)
        return result

    # 2. Primary Search: Open-Meteo (Cities & Postal Codes)
    try:
        async with httpx.AsyncClient(timeout=10, headers=USER_AGENT) as client:
            res = await client.get(
                GEOCODE_URL,
                params={"name": q, "count": 1, "language": "en", "format": "json"},
            )
            res.raise_for_status()
            data = res.json()
    except httpx.HTTPError:
        data = {}

    results = data.get("results")
    if results:
        top = results[0]
        parts = [top.get("name"), top.get("admin1"), top.get("country")]
        result = {
            "name": ", ".join([p for p in parts if p]),
            "lat": top["latitude"],
            "lon": top["longitude"],
        }
        _GEO_CACHE[cache_key] = (now, result)
        return result

    # 3. Fallback Search: OpenStreetMap Nominatim (Temples, Landmarks & Addresses)
    try:
        async with httpx.AsyncClient(timeout=10, headers=USER_AGENT) as client:
            nom_res = await client.get(
                NOMINATIM_SEARCH_URL,
                params={"q": q, "format": "json", "limit": 1, "accept-language": "en"},
            )
            nom_res.raise_for_status()
            nom_data = nom_res.json()
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Geocoding service temporarily unreachable. Try again.")

    if nom_data:
        top_nom = nom_data[0]
        short_name = ", ".join(top_nom["display_name"].split(",")[:3])
        result = {
            "name": short_name,
            "lat": float(top_nom["lat"]),
            "lon": float(top_nom["lon"]),
        }
        _GEO_CACHE[cache_key] = (now, result)
        return result

    raise HTTPException(status_code=404, detail=f"Location '{query}' not found. Try a city, landmark, or 'lat, lon'.")


async def fetch_live_and_forecast(lat: float, lon: float):
    coord_key = (round(lat, 2), round(lon, 2))
    now = time.monotonic()
    if coord_key in _WEATHER_CACHE:
        ts, cached_weather = _WEATHER_CACHE[coord_key]
        if now - ts < WEATHER_TTL:
            return cached_weather

    params = {
        "latitude": round(lat, 4),
        "longitude": round(lon, 4),
        "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m,is_day",
        "hourly": "temperature_2m,weather_code,precipitation_probability",
        "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        "forecast_days": 5,
        "timezone": "auto",
    }
    last_error = "Weather service temporarily unavailable."
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=12, headers=USER_AGENT) as client:
                res = await client.get(FORECAST_URL, params=params)
                if res.status_code == 200:
                    payload = res.json()
                    _WEATHER_CACHE[coord_key] = (time.monotonic(), payload)
                    return payload
                if res.status_code == 429:
                    last_error = "Weather provider is busy on shared cloud IP. Please wait 5 seconds and retry."
                    await asyncio.sleep(1.5 * (attempt + 1))
                    continue
                last_error = f"Weather provider returned status {res.status_code}."
        except httpx.HTTPError:
            last_error = "Unable to reach Open-Meteo weather API. Please retry."
            await asyncio.sleep(1.0)

    # Serve stale cache if available during transient rate limit
    if coord_key in _WEATHER_CACHE:
        return _WEATHER_CACHE[coord_key][1]

    raise HTTPException(status_code=502, detail=last_error)


async def fetch_range_weather(lat: float, lon: float, start: date, end: date):
    today = date.today()
    url = ARCHIVE_URL if end < today else FORECAST_URL
    params = {
        "latitude": lat,
        "longitude": lon,
        "start_date": start.isoformat(),
        "end_date": end.isoformat(),
        "daily": "temperature_2m_max,temperature_2m_min",
        "timezone": "auto",
    }
    data = None
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=12, headers=USER_AGENT) as client:
                res = await client.get(url, params=params)
                if res.status_code == 429:
                    await asyncio.sleep(1.5 * (attempt + 1))
                    continue
                data = res.json()
                break
        except httpx.HTTPError:
            if attempt == 2:
                raise HTTPException(status_code=502, detail="Network error while fetching historical/range weather.")
            await asyncio.sleep(1.0)

    if not data or "daily" not in data or not data["daily"].get("time"):
        reason = data.get("reason") if isinstance(data, dict) else None
        raise HTTPException(status_code=400, detail=reason or "Could not fetch weather for that date range.")

    daily = data["daily"]
    max_temps = [t for t in daily["temperature_2m_max"] if t is not None]
    min_temps = [t for t in daily["temperature_2m_min"] if t is not None]

    avg_max = round(sum(max_temps) / len(max_temps), 1) if max_temps else None
    avg_min = round(sum(min_temps) / len(min_temps), 1) if min_temps else None
    summary = "; ".join(
        f"{d}: {mn}°C – {mx}°C"
        for d, mn, mx in zip(daily["time"], daily["temperature_2m_min"], daily["temperature_2m_max"])
    )
    return avg_max, avg_min, summary