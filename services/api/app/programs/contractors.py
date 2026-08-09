"""Curated contractors matched to a property ZIP/state and plan task type."""

from __future__ import annotations

import json
import math
import re
from functools import lru_cache
from pathlib import Path

from app.rules.rulebook import LocalHelp

CONTRACTORS_PATH = Path(__file__).resolve().parents[2] / "programs" / "contractors.json"

RULE_CONTRACTOR_CATEGORIES: dict[str, list[str]] = {
    "ibhs.combustibles_under_deck": ["junk_haul", "handyman"],
    "ibhs.dead_vegetation": ["landscaping", "vegetation", "tree_service"],
    "ibhs.outer_zone_fuels": ["landscaping", "vegetation", "tree_service"],
    "ibhs.overhanging_limbs": ["tree_service"],
    "ibhs.zone0_noncombustible": ["landscaping", "handyman"],
    "ibhs.roof_debris": ["handyman", "tree_service"],
    "ibhs.gutters_clear": ["handyman"],
    "ibhs.ember_resistant_vents": ["handyman"],
    "ibhs.firewood_clearance": ["landscaping", "handyman"],
    "ibhs.fence_not_attached": ["handyman"],
    "prc4291.dead_vegetation": ["landscaping", "vegetation", "tree_service"],
    "prc4291.outer_zone": ["landscaping", "vegetation", "tree_service"],
    "zone0.combustible_mulch": ["landscaping", "handyman"],
}

ZIP_RE = re.compile(r"\b(\d{5})(?:-\d{4})?\b")

STATE_FROM_ADDRESS: list[tuple[str, str]] = [
    (", texas", "TX"),
    (" texas ", "TX"),
    (", california", "CA"),
    (" california ", "CA"),
]

CA_ONLY_AGENCIES = {
    "Diablo Fire Safe Council",
    "San Ramon Valley Fire Protection District",
    "Contra Costa County Fire Protection District",
    "Moraga-Orinda Fire District",
}


def zip_from_address(address: str | None) -> str | None:
    if not address:
        return None
    match = ZIP_RE.search(address)
    return match.group(1) if match else None


def infer_state_code(state_code: str | None, address: str | None) -> str | None:
    if state_code:
        return state_code.upper()
    if not address:
        return None
    lower = f" {address.lower()} "
    for needle, code in STATE_FROM_ADDRESS:
        if needle in lower:
            return code
    return None


def _miles_between(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    earth_radius_miles = 3958.8
    p1, p2 = math.radians(lat1), math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lng = math.radians(lng2 - lng1)
    a = math.sin(delta_lat / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(delta_lng / 2) ** 2
    return earth_radius_miles * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _property_in_california(
    state_code: str | None,
    property_lat: float | None,
    property_lng: float | None,
) -> bool:
    if state_code:
        return state_code.upper() == "CA"
    if property_lat is None or property_lng is None:
        return False
    return 32.0 <= property_lat <= 42.5 and -124.5 <= property_lng <= -114.0


def filter_rulebook_local_help(
    entries: list[LocalHelp],
    *,
    state_code: str | None,
    address: str | None,
    property_lat: float | None,
    property_lng: float | None,
) -> list[LocalHelp]:
    """Drop California-only programme entries when the property is not in California."""
    resolved = infer_state_code(state_code, address)
    in_ca = _property_in_california(resolved, property_lat, property_lng)
    if in_ca:
        return entries
    return [
        entry
        for entry in entries
        if entry.agency not in CA_ONLY_AGENCIES and not entry.applies_to_districts
    ]


@lru_cache
def _all_contractors() -> list[dict]:
    return json.loads(CONTRACTORS_PATH.read_text())["contractors"]


def _contractor_matches_location(
    entry: dict,
    *,
    state_code: str | None,
    zip_code: str | None,
) -> bool:
    states = entry.get("states") or []
    prefixes = entry.get("zip_prefixes") or []
    if states and state_code and state_code.upper() not in [s.upper() for s in states]:
        return False
    if prefixes and zip_code:
        if zip_code[:3] not in prefixes:
            return False
    elif prefixes and not zip_code:
        return False
    return not (states and not state_code)


def contractors_for_rule(
    rule_id: str,
    *,
    state_code: str | None,
    address: str | None,
    property_lat: float | None,
    property_lng: float | None,
    limit: int = 2,
) -> list[LocalHelp]:
    categories = RULE_CONTRACTOR_CATEGORIES.get(rule_id)
    if not categories:
        return []

    zip_code = zip_from_address(address)
    resolved_state = infer_state_code(state_code, address)
    candidates = [
        entry
        for entry in _all_contractors()
        if set(entry.get("categories") or []) & set(categories)
        and _contractor_matches_location(entry, state_code=resolved_state, zip_code=zip_code)
    ]

    if property_lat is not None and property_lng is not None:
        candidates.sort(
            key=lambda entry: _miles_between(
                property_lat,
                property_lng,
                entry["lat"],
                entry["lng"],
            )
            if entry.get("lat") is not None and entry.get("lng") is not None
            else 9999.0
        )

    results: list[LocalHelp] = []
    for entry in candidates[:limit]:
        results.append(
            LocalHelp(
                agency=entry["name"],
                note=entry["note"],
                url=entry.get("url"),
                phone=entry.get("phone"),
                cost_hint=entry.get("cost_hint"),
                address=entry.get("address"),
                lat=entry.get("lat"),
                lng=entry.get("lng"),
            )
        )
    return results
