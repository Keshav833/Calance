from datetime import datetime, timezone as dt_timezone

import pytest

from events.models import Event

pytestmark = pytest.mark.django_db

EVENTS_URL = "/api/events"


def event_url(event):
    """Return the detail URL for an event."""
    return f"{EVENTS_URL}/{event.id}"


def create_event(**overrides):
    """Create an event directly in the database for delete tests."""
    defaults = {
        "code": "EVT-DELETE",
        "name": "Delete Event",
        "venue": "Delete Arena",
        "category": "concert",
        "starts_at": datetime(2027, 1, 1, 18, 0, tzinfo=dt_timezone.utc),
        "price": "10.00",
        "seats_available": 10,
    }
    defaults.update(overrides)
    return Event.objects.create(**defaults)


class TestDeleteEvent:
    def test_unauthenticated_gets_401(self, anon_client):
        event = create_event()

        response = anon_client.delete(event_url(event))

        assert response.status_code == 401

    def test_non_admin_gets_403(self, user_client):
        event = create_event()

        response = user_client.delete(event_url(event))

        assert response.status_code == 403

    def test_unknown_id_returns_404(self, admin_client):
        event = create_event()
        missing_url = f"{EVENTS_URL}/{event.id + 1000}"

        response = admin_client.delete(missing_url)

        assert response.status_code == 404

    def test_admin_can_delete_event(self, admin_client):
        event = create_event(code="EVT-GONE")

        response = admin_client.delete(event_url(event))

        assert response.status_code == 204
        assert not Event.objects.filter(pk=event.pk).exists()

    def test_deleting_twice_returns_404(self, admin_client):
        event = create_event()

        first = admin_client.delete(event_url(event))
        second = admin_client.delete(event_url(event))

        assert first.status_code == 204
        assert second.status_code == 404

    def test_other_events_are_unaffected(self, admin_client):
        event = create_event(code="EVT-GONE", name="Gone Event")
        other = create_event(code="EVT-STAYS", name="Stays Event")

        response = admin_client.delete(event_url(event))

        assert response.status_code == 204
        assert not Event.objects.filter(pk=event.pk).exists()
        assert Event.objects.filter(pk=other.pk).exists()
        other.refresh_from_db()
        assert other.code == "EVT-STAYS"
        assert other.name == "Stays Event"
