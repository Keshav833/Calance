from datetime import timedelta

import pytest
from django.utils import timezone

from events.models import Event

pytestmark = pytest.mark.django_db

SEARCH_URL = "/api/events/search"


def create_event(**overrides):
    """Create an event directly in the database for search tests."""
    defaults = {
        "code": "EVT-SEARCH",
        "name": "Search Event",
        "venue": "Search Arena",
        "category": "concert",
        "starts_at": timezone.now() + timedelta(days=1),
        "price": "10.00",
        "seats_available": 10,
    }
    defaults.update(overrides)
    return Event.objects.create(**defaults)


class TestSearchEvents:
    def test_unauthenticated_gets_401(self, anon_client):
        response = anon_client.get(SEARCH_URL)

        assert response.status_code == 401

    def test_invalid_category_returns_400(self, user_client):
        response = user_client.get(SEARCH_URL, {"category": "invalid"})

        assert response.status_code == 400
        assert "category" in response.data

    def test_malformed_date_returns_400(self, user_client):
        response = user_client.get(SEARCH_URL, {"date_from": "not-a-date"})

        assert response.status_code == 400
        assert "date_from" in response.data

    def test_malformed_price_returns_400(self, user_client):
        response = user_client.get(SEARCH_URL, {"min_price": "abc"})

        assert response.status_code == 400
        assert "min_price" in response.data

    def test_date_from_after_date_to_returns_400(self, user_client):
        response = user_client.get(
            SEARCH_URL, {"date_from": "2026-12-22", "date_to": "2026-12-21"}
        )

        assert response.status_code == 400
        assert "date_from" in response.data or "date_to" in response.data

    def test_min_price_greater_than_max_price_returns_400(self, user_client):
        response = user_client.get(
            SEARCH_URL, {"min_price": "50", "max_price": "10"}
        )

        assert response.status_code == 400
        assert "min_price" in response.data or "max_price" in response.data

    def test_no_matches_returns_empty_list(self, user_client):
        create_event(code="EVT-FUTURE", name="Future Show")

        response = user_client.get(SEARCH_URL, {"name": "does-not-exist"})

        assert response.status_code == 200
        assert response.data == []

    def test_search_only_includes_upcoming_events(self, user_client):
        create_event(
            code="EVT-PAST",
            name="Rock Past",
            starts_at=timezone.now() - timedelta(days=1),
        )
        create_event(
            code="EVT-FUTURE",
            name="Rock Future",
            starts_at=timezone.now() + timedelta(days=1),
        )

        response = user_client.get(SEARCH_URL, {"name": "rock"})

        assert response.status_code == 200
        assert [event["code"] for event in response.data] == ["EVT-FUTURE"]

    def test_combined_query_filters_events(self, user_client):
        create_event(
            code="EVT-CONCERT",
            name="Jazz Night",
            venue="Blue Note",
            category="concert",
            starts_at=timezone.now() + timedelta(days=1),
            price="30.00",
        )
        create_event(
            code="EVT-SPORTS",
            name="Ball Game",
            venue="Stadium",
            category="sports",
            starts_at=timezone.now() + timedelta(days=2),
            price="15.00",
        )

        response = user_client.get(
            SEARCH_URL,
            {
                "category": "concert",
                "venue": "note",
                "min_price": "25",
            },
        )

        assert response.status_code == 200
        assert [event["code"] for event in response.data] == ["EVT-CONCERT"]
