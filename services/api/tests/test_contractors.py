"""Contractor matching by ZIP and state (static list retired for plan help)."""

from app.programs.contractor_search import _city_from_address
from app.programs.contractors import filter_rulebook_local_help
from app.rules.rulebook import LocalHelp


def test_zip_from_texas_address():
    from app.programs.contractors import zip_from_address

    assert zip_from_address("Sandra Lynn Drive, Flower Mound, Texas 75022") == "75022"


def test_fremont_city_parse():
    assert _city_from_address("Redwood Plaza, Fremont, California") == "Fremont"


def test_non_california_filters_ca_programmes():
    entries = [
        LocalHelp(agency="Diablo Fire Safe Council", note="CA only"),
        LocalHelp(agency=None, note="DIY"),
    ]
    filtered = filter_rulebook_local_help(
        entries,
        state_code=None,
        address="Flower Mound, Texas 75022",
        property_lat=33.03,
        property_lng=-97.09,
    )
    assert len(filtered) == 1
    assert filtered[0].agency is None
