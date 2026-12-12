from datetime import date, datetime, timezone as dt_timezone
from decimal import Decimal

import pytest

from events.filters import filter_events
from events.models import Event

pytestmark = pytest.mark.django_db


def create_event(**overrides):
    """Create an event directly in the database for filter tests."""
    defaults = {
        "code": "EVT-UNIT",
        "name": "Unit Event",
        "venue": "Unit Venue",
        "category": "concert",
        "starts_at": datetime(2026, 12, 20, 19, 0, tzinfo=dt_timezone.utc),
        "price": "10.00",
        "seats_available": 10,
    }
    defaults.update(overrides)
    return Event.objects.create(**defaults)


def codes(queryset):
    """Return event codes from a queryset as a set."""
    return {event.code for event in queryset}


@pytest.fixture(autouse=True)
def sample_events():
    create_event(
        code="EVT-ROCK",
        name="Rock Night",
        venue="Madison Square",
        category="concert",
        starts_at=datetime(2026, 12, 20, 19, 0, tzinfo=dt_timezone.utc),
        price="20.00",
    )
    create_event(
        code="EVT-JAZZ",
        name="Jazz Evening",
        venue="Blue Note",
        category="concert",
        starts_at=datetime(2026, 12, 21, 20, 0, tzinfo=dt_timezone.utc),
        price="30.00",
    )
    create_event(
        code="EVT-TECH",
        name="Tech Conf",
        venue="Convention Center",
        category="conference",
        starts_at=datetime(2026, 12, 22, 9, 0, tzinfo=dt_timezone.utc),
        price="50.00",
    )
    create_event(
        code="EVT-FOOT",
        name="Football Final",
        venue="Stadium",
        category="sports",
        starts_at=datetime(2026, 12, 23, 15, 0, tzinfo=dt_timezone.utc),
        price="15.00",
    )


class TestFilterEvents:
    def test_name_partial_case_insensitive(self):
        queryset = filter_events(Event.objects.all(), {"name": "rock"})
        assert codes(queryset) == {"EVT-ROCK"}

        queryset = filter_events(Event.objects.all(), {"name": "JAZZ"})
        assert codes(queryset) == {"EVT-JAZZ"}

    def test_venue_partial_case_insensitive(self):
        queryset = filter_events(Event.objects.all(), {"venue": "blue"})
        assert codes(queryset) == {"EVT-JAZZ"}

        queryset = filter_events(Event.objects.all(), {"venue": "STADIUM"})
        assert codes(queryset) == {"EVT-FOOT"}

    def test_category_exact_match(self):
        queryset = filter_events(Event.objects.all(), {"category": "conference"})
        assert codes(queryset) == {"EVT-TECH"}

        queryset = filter_events(Event.objects.all(), {"category": "conf"})
        assert codes(queryset) == set()

    def test_date_from_is_inclusive(self):
        queryset = filter_events(
            Event.objects.all(), {"date_from": date(2026, 12, 21)}
        )
        assert codes(queryset) == {"EVT-JAZZ", "EVT-TECH", "EVT-FOOT"}

    def test_date_to_is_inclusive(self):
        queryset = filter_events(
            Event.objects.all(), {"date_to": date(2026, 12, 21)}
        )
        assert codes(queryset) == {"EVT-ROCK", "EVT-JAZZ"}

    def test_min_price_is_inclusive(self):
        queryset = filter_events(
            Event.objects.all(), {"min_price": Decimal("20.00")}
        )
        assert codes(queryset) == {"EVT-ROCK", "EVT-JAZZ", "EVT-TECH"}

    def test_max_price_is_inclusive(self):
        queryset = filter_events(
            Event.objects.all(), {"max_price": Decimal("20.00")}
        )
        assert codes(queryset) == {"EVT-ROCK", "EVT-FOOT"}

    def test_combines_params_with_and(self):
        params = {
            "name": "jazz",
            "venue": "note",
            "category": "concert",
            "date_from": date(2026, 12, 21),
            "date_to": date(2026, 12, 21),
            "min_price": Decimal("30.00"),
            "max_price": Decimal("30.00"),
        }

        queryset = filter_events(Event.objects.all(), params)

        assert codes(queryset) == {"EVT-JAZZ"}
