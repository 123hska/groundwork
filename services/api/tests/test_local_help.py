"""Local-help filtering when fire district is missing from the property record."""

from app.routers.scans import _local_help_for_district
from app.rules.rulebook import LocalHelp


def test_unresolved_district_does_not_guess_fire_agencies():
    entries = [
        LocalHelp(agency=None, note="DIY"),
        LocalHelp(
            agency="Near office",
            note="Near",
            lat=37.56,
            lng=-121.99,
            applies_to_districts=["Near District"],
        ),
    ]
    matched = _local_help_for_district(
        entries,
        fire_district=None,
        property_lat=37.551,
        property_lng=-121.989,
        state_code="CA",
    )
    agencies = [entry.agency for entry in matched]
    assert agencies == [None]


def test_out_of_state_property_gets_no_district_offices():
    entries = [
        LocalHelp(agency=None, note="DIY"),
        LocalHelp(
            agency="San Ramon Valley Fire Protection District",
            note="Bay Area",
            lat=37.774289,
            lng=-121.982481,
            applies_to_districts=["SRVFPD"],
        ),
    ]
    matched = _local_help_for_district(
        entries,
        fire_district=None,
        property_lat=33.0333588,
        property_lng=-97.0977862,
        state_code="TX",
    )
    agencies = [entry.agency for entry in matched]
    assert agencies == [None]
