"""Local-help filtering when fire district is missing from the property record."""

from app.routers.scans import _local_help_for_district
from app.rules.rulebook import LocalHelp


def test_unresolved_district_includes_nearest_offices_with_coordinates():
    entries = [
        LocalHelp(agency=None, note="DIY"),
        LocalHelp(
            agency="Far office",
            note="Far",
            lat=38.0,
            lng=-122.0,
            applies_to_districts=["Far District"],
        ),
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
    )
    agencies = [entry.agency for entry in matched]
    assert agencies[0] is None
    assert "Near office" in agencies
    assert "Far office" not in agencies
