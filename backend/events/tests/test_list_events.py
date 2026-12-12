from datetime import timedelta

import pytest
from django.utils import timezone

from events.models import Event

pytestmark = pytest.mark.django_db

EVENTS_URL = "/api/events"

EXPECTED_FIELDS = {
    "id",
    "code",
    "name",
    "venue",
    "category",
    "starts_at",
    "price",
    "seats_available",
}


def create_event(**overrides):
    """Create an event directly in the database for list tests."""
    defaults = {
        "code": "EVT-LIST",
        "name": "Listed Event",
        "venue": "Test Arena",
        "category": "concert",
        "starts_at": timezone.now() + timedelta(days=1),
        "price": "10.00",
        "seats_available": 10,
    }
    defaults.update(overrides)
    return Event.objects.create(**defaults)


class TestListEvents:
    def test_unauthenticated_gets_401(self, anon_client):
        response = anon_client.get(EVENTS_URL)

        assert response.status_code == 401

    def test_returns_future_events_and_hides_past_events(self, user_client):
        create_event(code="EVT-PAST", starts_at=timezone.now() - timedelta(days=1))
        create_event(code="EVT-FUTURE", starts_at=timezone.now() + timedelta(days=1))

        response = user_client.get(EVENTS_URL)

        assert response.status_code == 200
        assert isinstance(response.data, list)
        assert [event["code"] for event in response.data] == ["EVT-FUTURE"]

    def test_hides_event_starting_now_or_one_second_ago(self, user_client):
        create_event(code="EVT-NOW", starts_at=timezone.now())
        create_event(
            code="EVT-ONE-SECOND-AGO",
            starts_at=timezone.now() - timedelta(seconds=1),
        )
        create_event(code="EVT-FUTURE", starts_at=timezone.now() + timedelta(days=1))

        response = user_client.get(EVENTS_URL)

        assert response.status_code == 200
        assert [event["code"] for event in response.data] == ["EVT-FUTURE"]

    def test_orders_by_starts_at_ascending(self, user_client):
        now = timezone.now()
        create_event(code="EVT-LATE", starts_at=now + timedelta(days=3))
        create_event(code="EVT-EARLY", starts_at=now + timedelta(days=1))
        create_event(code="EVT-MID", starts_at=now + timedelta(days=2))

        response = user_client.get(EVENTS_URL)

        assert response.status_code == 200
        codes = [event["code"] for event in response.data]
        assert codes == ["EVT-EARLY", "EVT-MID", "EVT-LATE"]

    def test_empty_database_returns_empty_list(self, user_client):
        response = user_client.get(EVENTS_URL)

        assert response.status_code == 200
        assert response.data == []

    def test_normal_user_and_admin_both_get_200(self, user_client, admin_client):
        create_event(code="EVT-FUTURE", starts_at=timezone.now() + timedelta(days=1))

        user_response = user_client.get(EVENTS_URL)
        admin_response = admin_client.get(EVENTS_URL)

        assert user_response.status_code == 200
        assert admin_response.status_code == 200

    def test_response_items_have_expected_fields(self, user_client):
        starts_at = timezone.now() + timedelta(days=1)
        create_event(
            code="EVT-FIELDS",
            name="Fields Event",
            venue="Fields Arena",
            category="concert",
            starts_at=starts_at,
            price="12.50",
            seats_available=25,
        )

        response = user_client.get(EVENTS_URL)

        assert response.status_code == 200
        assert len(response.data) == 1
        item = response.data[0]
        assert EXPECTED_FIELDS <= set(item)
        assert item["code"] == "EVT-FIELDS"
        assert item["name"] == "Fields Event"
        assert item["venue"] == "Fields Arena"
        assert item["category"] == "concert"
        assert item["starts_at"] is not None
        assert float(item["price"]) == 12.5
        assert item["seats_available"] == 25
