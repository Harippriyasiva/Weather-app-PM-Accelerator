import asyncio
import re
import time
from collections import Counter
from datetime import datetime, date
import httpx
from fastapi import HTTPException

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
MET_NO_URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact"

USER_AGENT = {"User-Agent": "WeatherIntelApp/1.0 (https://weather-app-pm-accelerator-bt1z.onrender.com)"}

_GEO_CACHE: dict[str, tuple[float, dict]] = {
    "bengaluru": (1e18, {"name": "Bengaluru, Karnataka, India", "lat": 12.9716, "lon": 77.5946}),
    "bangalore": (1e18, {"name": "Bengaluru, Karnataka, India", "lat": 12.9716, "lon": 77.5946}),
    "chennai": (1e18, {"name": "Chennai, Tamil Nadu, India", "lat": 13.0827, "lon": 80.2707}),
    "new york": (1e18, {"name": "New York, New York, United States", "lat": 40.7128, "lon": -74.0060}),
    "london": (1e18, {"name": "London, England, United Kingdom", "lat": 51.5074, "lon": -0.1278}),
    "tokyo": (1e18, {"name": "Tokyo, Tokyo, Japan", "lat": 35.6762, "lon": 139.6503}),
    "korea": (1e18, {"name": "Seoul, South Korea", "lat": 37.5665, "lon": 126.9780}),
    "south korea": (1e18, {"name": "Seoul, South Korea", "lat": 37.5665, "lon": 126.9780}),
    "norland": (1e18, {"name": "Norland, Haliburton County, Ontario, Canada", "lat": 44.7334, "lon": -78.8163}),
}
_WEATHER_CACHE: dict[tuple[float, float], tuple[float, dict]] = {}
_RANGE_CACHE: dict[tuple, tuple[float, tuple]] = {}
GEO_TTL = 86400
WEATHER_TTL = 600


def _met_symbol_to_wmo(symbol: str) -> int:
    s = (symbol or "").lower()
    if "thunder" in s:
        return 95
    if "snow" in s or "sleet" in s:
        return 71
    if "rain" in s or "drizzle" in s:
        return 61
    if "fog" in s:
        return 45
    if "cloudy" in s:
        return 3
    if "partlycloudy" in s or "fair" in s:
        return 2
    return 0


async def _fetch_met_raw(lat: float, lon: float) -> dict:
    async with httpx.AsyncClient(timeout=12, headers=USER_AGENT) as client:
        res = await client.get(MET_NO_URL, params={"lat": round(lat, 4), "lon": round(lon, 4)})
        res.raise_for_status()
        return res.json()


async def _fetch_from_met_no(lat: float, lon: float) -> dict:
    raw = await _fetch_met_raw(lat, lon)
    timeseries = raw["properties"]["timeseries"]
    now_entry = timeseries[0]
    now_details = now_entry["data"]["instant"]["details"]
    now_next1 = now_entry["data"].get("next_1_hours", {})
    now_symbol = now_next1.get("summary", {}).get("symbol_code", "fair_day")
    now_precip = now_next1.get("details", {}).get("probability_of_precipitation", 0) or 0

    hourly_time, hourly_temp, hourly_code, hourly_precip = [], [], [], []
    daily_buckets: dict[str, dict] = {}

    for item in timeseries:
        ts = item["time"]
        day_str = ts[:10]
        details = item["data"]["instant"]["details"]
        temp = details.get("air_temperature")
        next_block = item["data"].get("next_1_hours") or item["data"].get("next_6_hours") or {}
        sym = next_block.get("summary", {}).get("symbol_code", "fair_day")
        code = _met_symbol_to_wmo(sym)
        prob = next_block.get("details", {}).get("probability_of_precipitation", 0) or 0

        if len(hourly_time) < 24:
            hourly_time.append(ts[:16])
            hourly_temp.append(temp)
            hourly_code.append(code)
            hourly_precip.append(round(prob))

        if day_str not in daily_buckets and len(daily_buckets) < 5:
            daily_buckets[day_str] = {"temps": [], "codes": [], "probs": []}
        if day_str in daily_buckets:
            if temp is not None:
                daily_buckets[day_str]["temps"].append(temp)
            daily_buckets[day_str]["codes"].append(code)
            daily_buckets[day_str]["probs"].append(prob)

    days = list(daily_buckets.keys())[:5]
    return {
        "current": {
            "time": now_entry["time"][:16],
            "temperature_2m": now_details.get("air_temperature"),
            "relative_humidity_2m": round(now_details.get("relative_humidity", 50)),
            "apparent_temperature": now_details.get("air_temperature"),
            "precipitation_probability": round(now_precip),
            "weather_code": _met_symbol_to_wmo(now_symbol),
            "wind_speed_10m": round((now_details.get("wind_speed", 0) or 0) * 3.6, 1),
            "is_day": 1 if "day" in now_symbol else 0,
        },
        "hourly": {
            "time": hourly_time,
            "temperature_2m": hourly_temp,
            "weather_code": hourly_code,
            "precipitation_probability": hourly_precip,
        },
        "daily": {
            "time": days,
            "weather_code": [Counter(daily_buckets[d]["codes"]).most_common(1)[0][0] for d in days],
            "temperature_2m_max": [max(daily_buckets[d]["temps"]) for d in days],
            "temperature_2m_min": [min(daily_buckets[d]["temps"]) for d in days],
            "precipitation_probability_max": [round(max(daily_buckets[d]["probs"] or [0])) for d in days],
        },
    }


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
        if ts > 1e17 or (now - ts < GEO_TTL):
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
                    params={"lat": lat, "lon": lon, "format": "jsonv2", "zoom": 14, "accept-language": "en"},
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
                    parts = [p for p in [place, addr.get("state"), addr.get("country")] if p]
                    if parts:
                        label = ", ".join(dict.fromkeys(parts))
                        result = {"name": f"{label} ({lat:.2f}°, {lon:.2f}°)", "lat": lat, "lon": lon}
                        _GEO_CACHE[cache_key] = (now, result)
                        return result
        except httpx.HTTPError:
            pass
        result = {"name": f"Coordinates ({lat:.4f}°, {lon:.4f}°)", "lat": lat, "lon": lon}
        _GEO_CACHE[cache_key] = (now, result)
        return result

    # 2. Primary Search: Open-Meteo Geocoding
    try:
        async with httpx.AsyncClient(timeout=8, headers=USER_AGENT) as client:
            res = await client.get(
                GEOCODE_URL,
                params={"name": q, "count": 1, "language": "en", "format": "json"},
            )
            if res.status_code == 200:
                results = res.json().get("results")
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
    except httpx.HTTPError:
        pass

    # 3. Fallback Search: OpenStreetMap Nominatim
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

    try:
        async with httpx.AsyncClient(timeout=8, headers=USER_AGENT) as client:
            res = await client.get(FORECAST_URL, params=params)
            if res.status_code == 200:
                payload = res.json()
                _WEATHER_CACHE[coord_key] = (time.monotonic(), payload)
                return payload
    except httpx.HTTPError:
        pass

    try:
        payload = await _fetch_from_met_no(lat, lon)
        _WEATHER_CACHE[coord_key] = (time.monotonic(), payload)
        return payload
    except Exception:
        if coord_key in _WEATHER_CACHE:
            return _WEATHER_CACHE[coord_key][1]
        raise HTTPException(status_code=502, detail="Weather providers temporarily unreachable. Please retry.")


async def fetch_range_weather(lat: float, lon: float, start: date, end: date):
    range_key = (round(lat, 2), round(lon, 2), start.isoformat(), end.isoformat())
    now = time.monotonic()
    if range_key in _RANGE_CACHE:
        ts, cached_tuple = _RANGE_CACHE[range_key]
        if now - ts < WEATHER_TTL:
            return cached_tuple

    today = date.today()
    url = ARCHIVE_URL if end < today else FORECAST_URL
    params = {
        "latitude": round(lat, 4),
        "longitude": round(lon, 4),
        "start_date": start.isoformat(),
        "end_date": end.isoformat(),
        "daily": "temperature_2m_max,temperature_2m_min",
        "timezone": "auto",
    }

    # 1. Try Open-Meteo first
    try:
        async with httpx.AsyncClient(timeout=10, headers=USER_AGENT) as client:
            res = await client.get(url, params=params)
            if res.status_code == 200:
                data = res.json()
                if "daily" in data and data["daily"].get("time"):
                    daily = data["daily"]
                    max_temps = [t for t in daily["temperature_2m_max"] if t is not None]
                    min_temps = [t for t in daily["temperature_2m_min"] if t is not None]
                    avg_max = round(sum(max_temps) / len(max_temps), 1) if max_temps else None
                    avg_min = round(sum(min_temps) / len(min_temps), 1) if min_temps else None
                    summary = "; ".join(
                        f"{d}: {mn}°C – {mx}°C"
                        for d, mn, mx in zip(daily["time"], daily["temperature_2m_min"], daily["temperature_2m_max"])
                    )
                    result = (avg_max, avg_min, summary)
                    _RANGE_CACHE[range_key] = (time.monotonic(), result)
                    return result
    except httpx.HTTPError:
        pass

    # 2. Fallback to MET Norway for current/upcoming date ranges when Open-Meteo is rate-limited
    if end >= today:
        try:
            raw = await _fetch_met_raw(lat, lon)
            buckets: dict[str, list[float]] = {}
            for item in raw["properties"]["timeseries"]:
                day_str = item["time"][:10]
                if start.isoformat() <= day_str <= end.isoformat():
                    temp = item["data"]["instant"]["details"].get("air_temperature")
                    if temp is not None:
                        buckets.setdefault(day_str, []).append(temp)

            if buckets:
                days = sorted(buckets.keys())
                daily_max = [round(max(buckets[d]), 1) for d in days]
                daily_min = [round(min(buckets[d]), 1) for d in days]
                avg_max = round(sum(daily_max) / len(daily_max), 1)
                avg_min = round(sum(daily_min) / len(daily_min), 1)
                summary = "; ".join(f"{d}: {mn}°C – {mx}°C" for d, mn, mx in zip(days, daily_min, daily_max))
                result = (avg_max, avg_min, summary)
                _RANGE_CACHE[range_key] = (time.monotonic(), result)
                return result
        except Exception:
            pass

    raise HTTPException(
        status_code=502,
        detail="Weather provider rate-limited on shared cloud IP. Please retry in a few seconds.",
    )