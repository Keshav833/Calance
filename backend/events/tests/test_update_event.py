from datetime import datetime, timezone as dt_timezone

import pytest

from events.models import Event

pytestmark = pytest.mark.django_db

EVENTS_URL = "/api/events"

VALID_UPDATE = {
    "code": "EVT-UPDATE",
    "name": "Updated Event",
    "venue": "Updated Arena",
    "category": "concert",
    "starts_at": "2027-02-01T18:00:00+00:00",
    "price": "25.50",
    "seats_available": 50,
}


def event_url(event):
    """Return the detail URL for an event."""
    return f"{EVENTS_URL}/{event.id}"


def create_event(**overrides):
    """Create an event directly in the database for update tests."""
    defaults = {
        "code": "EVT-ORIGINAL",
        "name": "Original Event",
        "venue": "Original Arena",
        "category": "concert",
        "starts_at": datetime(2027, 1, 1, 18, 0, tzinfo=dt_timezone.utc),
        "price": "10.00",
        "seats_available": 10,
    }
    defaults.update(overrides)
    return Event.objects.create(**defaults)


class TestUpdateEvent:
    def test_unauthenticated_gets_401(self, anon_client):
        event = create_event()

        response = anon_client.put(event_url(event), VALID_UPDATE, format="json")

        assert response.status_code == 401

    def test_non_admin_gets_403(self, user_client):
        event = create_event()

        response = user_client.put(event_url(event), VALID_UPDATE, format="json")

        assert response.status_code == 403

    def test_unknown_id_returns_404(self, admin_client):
        event = create_event()
        missing_url = f"{EVENTS_URL}/{event.id + 1000}"

        response = admin_client.put(missing_url, VALID_UPDATE, format="json")

        assert response.status_code == 404

    def test_admin_can_update_event(self, admin_client):
        event = create_event(
            code="EVT-OLD",
            name="Old Name",
            venue="Old Venue",
            category="concert",
            price="10.00",
            seats_available=10,
        )
        payload = {
            **VALID_UPDATE,
            "code": "EVT-NEW",
            "name": "New Name",
            "venue": "New Venue",
            "category": "sports",
            "price": "25.50",
            "seats_available": 50,
        }

        response = admin_client.put(event_url(event), payload, format="json")

        assert response.status_code == 200
        assert response.data["code"] == "EVT-NEW"
        assert response.data["name"] == "New Name"
        assert response.data["venue"] == "New Venue"
        assert response.data["category"] == "sports"
        assert float(response.data["price"]) == 25.5
        assert response.data["seats_available"] == 50

        event.refresh_from_db()
        assert event.code == "EVT-NEW"
        assert event.name == "New Name"
        assert event.venue == "New Venue"
        assert event.category == "sports"
        assert float(event.price) == 25.5
        assert event.seats_available == 50

    def test_resubmitting_own_code_is_allowed(self, admin_client):
        event = create_event(code="EVT-SAME", name="Before Update")
        payload = {**VALID_UPDATE, "code": "EVT-SAME", "name": "After Update"}

        response = admin_client.put(event_url(event), payload, format="json")

        assert response.status_code == 200
        assert response.data["code"] == "EVT-SAME"
        assert response.data["name"] == "After Update"

        event.refresh_from_db()
        assert event.code == "EVT-SAME"
        assert event.name == "After Update"

    def test_another_events_code_is_rejected_and_db_unchanged(self, admin_client):
        event = create_event(code="EVT-A", name="Event A")
        other = create_event(code="EVT-B", name="Event B")
        payload = {**VALID_UPDATE, "code": "EVT-B", "name": "Hijacked"}

        response = admin_client.put(event_url(event), payload, format="json")

        assert response.status_code == 400
        assert "An event with this code already exists." in str(response.data)

        event.refresh_from_db()
        other.refresh_from_db()
        assert event.code == "EVT-A"
        assert event.name == "Event A"
        assert other.code == "EVT-B"
        assert other.name == "Event B"

    def test_negative_price_is_rejected(self, admin_client):
        event = create_event()
        payload = {**VALID_UPDATE, "price": "-1"}

        response = admin_client.put(event_url(event), payload, format="json")

        assert response.status_code == 400
        assert "price" in response.data

    def test_invalid_category_is_rejected(self, admin_client):
        event = create_event()
        payload = {**VALID_UPDATE, "category": "invalid"}

        response = admin_client.put(event_url(event), payload, format="json")

        assert response.status_code == 400
        assert "category" in response.data

    def test_negative_seats_are_rejected(self, admin_client):
        event = create_event()
        payload = {**VALID_UPDATE, "seats_available": -1}

        response = admin_client.put(event_url(event), payload, format="json")

        assert response.status_code == 400
        assert "seats_available" in response.data

    def test_missing_required_fields_are_rejected(self, admin_client):
        event = create_event()
        payload = {
            key: value
            for key, value in VALID_UPDATE.items()
            if key not in {"name", "price"}
        }

        response = admin_client.put(event_url(event), payload, format="json")

        assert response.status_code == 400
