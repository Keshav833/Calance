import pytest

from events.models import Event

pytestmark = pytest.mark.django_db


def create_event(**overrides):
    """Create an Event with sensible defaults for add-seats API tests."""
    data = {
        "code": "EVT-1",
        "name": "Event",
        "venue": "Hall",
        "category": "concert",
        "starts_at": "2030-01-01T20:00:00Z",
        "price": "9.99",
        "seats_available": 10,
    }
    data.update(overrides)
    return Event.objects.create(**data)


def add_seats_url(event):
    return f"/api/events/{event.id}/add-seats"


class TestAddSeatsApi:
    def test_admin_can_add_seats(self, admin_client):
        event = create_event(seats_available=10)

        response = admin_client.post(
            add_seats_url(event), {"seats": 50}, format="json"
        )

        assert response.status_code == 200
        assert response.data["id"] == event.id
        assert response.data["seats_available"] == 60
        assert response.data["code"] == event.code
        assert response.data["name"] == event.name

    @pytest.mark.parametrize(
        "seats",
        [0, -1, 1.5, 2.0, "2", "abc", None, True, False],
        ids=[
            "zero",
            "negative",
            "float_fraction",
            "float_whole",
            "numeric_string",
            "non_numeric_string",
            "null",
            "true",
            "false",
        ],
    )
    def test_invalid_seat_values_return_400_with_seats_key(
        self, admin_client, seats
    ):
        event = create_event(seats_available=10)

        response = admin_client.post(
            add_seats_url(event), {"seats": seats}, format="json"
        )

        assert response.status_code == 400
        assert "seats" in response.data

        event.refresh_from_db()
        assert event.seats_available == 10

    def test_missing_seats_key_returns_400_with_seats_key(self, admin_client):
        event = create_event(seats_available=10)

        response = admin_client.post(
            add_seats_url(event), {"quantity": 50}, format="json"
        )

        assert response.status_code == 400
        assert "seats" in response.data

        event.refresh_from_db()
        assert event.seats_available == 10

    def test_empty_body_returns_400(self, admin_client):
        event = create_event(seats_available=10)

        response = admin_client.post(add_seats_url(event), data={}, format="json")

        assert response.status_code == 400
        assert "seats" in response.data

        event.refresh_from_db()
        assert event.seats_available == 10

    def test_seats_overflow_returns_400_not_500(self, admin_client):
        event = create_event(seats_available=10)

        response = admin_client.post(
            add_seats_url(event), {"seats": 2147483647}, format="json"
        )

        assert response.status_code == 400
        assert "seats" in response.data

        event.refresh_from_db()
        assert event.seats_available == 10

    def test_nonexistent_event_as_admin_returns_404_detail(self, admin_client):
        response = admin_client.post(
            "/api/events/999999/add-seats", {"seats": 1}, format="json"
        )

        assert response.status_code == 404
        assert response.data["detail"] == "Event not found."

    def test_nonexistent_event_as_non_admin_returns_403(self, user_client):
        response = user_client.post(
            "/api/events/999999/add-seats", {"seats": 1}, format="json"
        )

        assert response.status_code == 403

    def test_unauthenticated_returns_401_and_keeps_seats(self, anon_client):
        event = create_event(seats_available=10)

        response = anon_client.post(
            add_seats_url(event), {"seats": 5}, format="json"
        )

        assert response.status_code == 401
        event.refresh_from_db()
        assert event.seats_available == 10

    def test_non_admin_returns_403_and_keeps_seats(self, user_client):
        event = create_event(seats_available=10)

        response = user_client.post(
            add_seats_url(event), {"seats": 5}, format="json"
        )

        assert response.status_code == 403
        event.refresh_from_db()
        assert event.seats_available == 10

    def test_other_events_seats_are_unaffected(self, admin_client):
        event = create_event(code="EVT-1", seats_available=10)
        other = create_event(code="EVT-2", seats_available=20)

        response = admin_client.post(
            add_seats_url(event), {"seats": 50}, format="json"
        )

        assert response.status_code == 200
        other.refresh_from_db()
        assert other.seats_available == 20
