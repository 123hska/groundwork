"""Find nearby contractors with Photon (OpenStreetMap), cached in feed_cache."""

from __future__ import annotations

import asyncio
import json
import math
import ssl
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import asdict, dataclass

import certifi

from app.db import pool
from app.geo.suggest import _cached, _store
from app.rules.rulebook import LocalHelp

PHOTON_ENDPOINT = "https://photon.komoot.io/api"
CACHE_SOURCE = "photon_contractors"
REQUEST_TIMEOUT_S = 8
MAX_RADIUS_MILES = 12.0

_SSL_CONTEXT = ssl.create_default_context(cafile=certifi.where())

CATEGORY_SEARCH: dict[str, str] = {
    "landscaping": "landscape contractor",
    "vegetation": "landscaping",
    "tree_service": "tree service",
    "junk_haul": "junk removal",
    "handyman": "handyman",
}

RULE_PRIMARY_CATEGORY: dict[str, str] = {
    "ibhs.combustibles_under_deck": "junk_haul",
    "ibhs.dead_vegetation": "landscaping",
    "ibhs.outer_zone_fuels": "landscaping",
    "ibhs.overhanging_limbs": "tree_service",
    "ibhs.zone0_noncombustible": "landscaping",
    "ibhs.roof_debris": "handyman",
    "ibhs.gutters_clear": "handyman",
    "ibhs.ember_resistant_vents": "handyman",
    "ibhs.firewood_clearance": "landscaping",
    "ibhs.fence_not_attached": "handyman",
    "prc4291.dead_vegetation": "landscaping",
    "prc4291.outer_zone": "landscaping",
    "zone0.combustible_mulch": "landscaping",
}


@dataclass(frozen=True)
class NearbyPlace:
    name: str
    lat: float
    lng: float
    address: str | None
    distance_miles: float


def _miles_between(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    earth_radius_miles = 3958.8
    p1, p2 = math.radians(lat1), math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lng = math.radians(lng2 - lng1)
    a = math.sin(delta_lat / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(delta_lng / 2) ** 2
    return earth_radius_miles * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _place_label(properties: dict) -> str | None:
    parts = [
        properties.get("housenumber"),
        properties.get("street"),
        properties.get("city") or properties.get("locality"),
        properties.get("state"),
        properties.get("postcode"),
    ]
    line = " ".join(str(p) for p in parts if p)
    return line or properties.get("name")


ALLOWED_OSM_KEYS = frozenset({"craft", "shop", "office", "company"})


def _fetch_nearby(query: str, lat: float, lng: float, limit: int = 12) -> list[NearbyPlace]:
    params = {
        "q": query,
        "lat": lat,
        "lon": lng,
        "limit": limit,
        "lang": "en",
    }
    url = f"{PHOTON_ENDPOINT}?{urllib.parse.urlencode(params)}"
    try:
        with urllib.request.urlopen(
            url, timeout=REQUEST_TIMEOUT_S, context=_SSL_CONTEXT
        ) as response:
            payload = json.load(response)
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        return []

    results: list[NearbyPlace] = []
    seen_names: set[str] = set()
    for feature in payload.get("features") or []:
        props = feature.get("properties") or {}
        osm_key = (props.get("osm_key") or "").lower()
        if osm_key and osm_key not in ALLOWED_OSM_KEYS:
            continue
        name = (props.get("name") or "").strip()
        if not name or len(name) < 3:
            continue
        country = (props.get("countrycode") or props.get("country") or "").upper()
        if country and country not in {"US", "USA", "UNITED STATES"}:
            continue
        city = props.get("city") or props.get("locality")
        if name.lower() == "landscaping" and not city:
            continue
        key = name.lower()
        if key in seen_names:
            continue
        coords = feature.get("geometry", {}).get("coordinates") or []
        if len(coords) < 2:
            continue
        place_lng, place_lat = float(coords[0]), float(coords[1])
        distance = _miles_between(lat, lng, place_lat, place_lng)
        if distance > MAX_RADIUS_MILES:
            continue
        seen_names.add(key)
        results.append(
            NearbyPlace(
                name=name,
                lat=place_lat,
                lng=place_lng,
                address=_place_label(props),
                distance_miles=round(distance, 1),
            )
        )
    results.sort(key=lambda place: place.distance_miles)
    return results


def _cache_key(lat: float, lng: float, category: str) -> str:
    return f"{round(lat, 3)}:{round(lng, 3)}:{category}"


def _city_from_address(address: str | None) -> str | None:
    if not address:
        return None
    parts = [part.strip() for part in address.split(",") if part.strip()]
    if len(parts) >= 3:
        return parts[-2]
    if len(parts) >= 2:
        return parts[1]
    return None


async def nearby_contractors_for_rule(
    rule_id: str,
    *,
    property_lat: float | None,
    property_lng: float | None,
    address: str | None = None,
    limit: int = 2,
) -> list[LocalHelp]:
    if property_lat is None or property_lng is None:
        return []

    category = RULE_PRIMARY_CATEGORY.get(rule_id)
    if not category:
        return []

    query = CATEGORY_SEARCH.get(category, category.replace("_", " "))
    city = _city_from_address(address)
    resolved_state = None
    if address and "california" in address.lower():
        resolved_state = "CA"
    elif address and "texas" in address.lower():
        resolved_state = "TX"
    if city:
        query = f"{query} {city}"
        if resolved_state:
            query = f"{query} {resolved_state}"
    key = _cache_key(property_lat, property_lng, category)

    # feed_cache is reference data: only the service role may write it, and the caller here holds a
    # user-scoped connection that cannot. Borrowing our own connection also keeps the upstream
    # lookup out of the caller's transaction, so a slow Photon does not hold their rows open.
    async with pool.acquire_service() as cache_conn:
        cached = await _cached(cache_conn, CACHE_SOURCE, key)
    if cached is not None:
        places = [NearbyPlace(**item) for item in cached]
    else:
        places = await asyncio.to_thread(_fetch_nearby, query, property_lat, property_lng)
        async with pool.acquire_service() as cache_conn:
            await _store(cache_conn, CACHE_SOURCE, key, [asdict(p) for p in places])

    results: list[LocalHelp] = []
    for place in places[:limit]:
        results.append(
            LocalHelp(
                agency=place.name,
                note=(
                    "Listed from OpenStreetMap near your property — call to confirm they "
                    "handle this kind of work and for a quote."
                ),
                url=None,
                phone=None,
                cost_hint="Call for a quote; rates vary",
                address=place.address,
                lat=place.lat,
                lng=place.lng,
            )
        )
    return results
