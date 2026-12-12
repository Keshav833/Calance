from datetime import timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone

from bookings.models import Booking
from events.models import Event

pytestmark = pytest.mark.django_db


def create_event(**overrides):
    """Create an Event with sensible defaults for cancel API tests."""
    data = {
        "code": "EVT-1",
        "name": "Event",
        "venue": "Hall",
        "category": "concert",
        "starts_at": timezone.now() + timedelta(days=7),
        "price": Decimal("499.50"),
        "seats_available": 7,
    }
    data.update(overrides)
    return Event.objects.create(**data)


def create_booking(user, event, **overrides):
    data = {
        "user": user,
        "event": event,
        "tickets": 3,
        "total_price": Decimal("1498.50"),
        "status": Booking.Status.CONFIRMED,
    }
    data.update(overrides)
    return Booking.objects.create(**data)


def cancel_url(booking):
    return f"/api/bookings/{booking.id}/cancel"


class TestCancelBookingApi:
    def test_unauthenticated_returns_401_and_changes_nothing(
        self, anon_client, user
    ):
        event = create_event(seats_available=7)
        booking = create_booking(user, event)

        response = anon_client.post(cancel_url(booking))

        assert response.status_code == 401
        booking.refresh_from_db()
        assert booking.status == Booking.Status.CONFIRMED
        event.refresh_from_db()
        assert event.seats_available == 7

    def test_success_returns_200_and_restores_seats(self, user_client, user):
        event = create_event(seats_available=7)
        booking = create_booking(user, event)

        response = user_client.post(cancel_url(booking))

        assert response.status_code == 200
        assert response.data["id"] == booking.id
        assert response.data["status"] == "cancelled"
        assert response.data["can_cancel"] is False
        assert response.data["total_price"] == "1498.50"

        booking.refresh_from_db()
        assert booking.status == Booking.Status.CANCELLED
        event.refresh_from_db()
        assert event.seats_available == 10

    def test_another_users_booking_returns_404_for_user_and_admin(
        self, user_client, admin_client, user
    ):
        other_user = get_user_model().objects.create_user(
            username="other-user",
            email="other@example.com",
            password="password123",
        )
        event = create_event(seats_available=7)
        booking = create_booking(other_user, event)

        user_response = user_client.post(cancel_url(booking))
        admin_response = admin_client.post(cancel_url(booking))

        assert user_response.status_code == 404
        assert user_response.data["detail"] == "Booking not found."
        assert admin_response.status_code == 404
        assert admin_response.data["detail"] == "Booking not found."

        booking.refresh_from_db()
        assert booking.status == Booking.Status.CONFIRMED
        event.refresh_from_db()
        assert event.seats_available == 7

    def test_unknown_booking_returns_404_detail(self, user_client):
        response = user_client.post("/api/bookings/999999/cancel")

        assert response.status_code == 404
        assert response.data["detail"] == "Booking not found."

    def test_second_cancel_returns_400_and_restores_only_once(
        self, user_client, user
    ):
        event = create_event(seats_available=7)
        booking = create_booking(user, event)

        first = user_client.post(cancel_url(booking))
        second = user_client.post(cancel_url(booking))

        assert first.status_code == 200
        assert second.status_code == 400
        assert (
            second.data["detail"]
            == "This booking has already been cancelled."
        )
        event.refresh_from_db()
        assert event.seats_available == 10

    def test_started_event_returns_400_and_stays_confirmed(
        self, user_client, user
    ):
        event = create_event(
            starts_at=timezone.now() - timedelta(days=1),
            seats_available=7,
        )
        booking = create_booking(user, event)

        response = user_client.post(cancel_url(booking))

        assert response.status_code == 400
        assert (
            response.data["detail"]
            == "This event has already started, so the booking can no longer be cancelled."
        )
        booking.refresh_from_db()
        assert booking.status == Booking.Status.CONFIRMED
        event.refresh_from_db()
        assert event.seats_available == 7

    def test_cancelled_booking_shows_in_my_bookings(
        self, user_client, user
    ):
        event = create_event(seats_available=7)
        booking = create_booking(user, event)

        user_client.post(cancel_url(booking))
        response = user_client.get("/api/bookings/me")

        assert response.status_code == 200
        item = response.data[0]
        assert item["id"] == booking.id
        assert item["status"] == "cancelled"
        assert item["can_cancel"] is False

    def test_freed_seats_can_be_booked_again(self, user_client, user):
        event = create_event(seats_available=10, price=Decimal("9.99"))

        first = user_client.post(
            f"/api/events/{event.id}/book", {"tickets": 3}, format="json"
        )
        assert first.status_code == 201
        booking_id = first.data["id"]

        cancel = user_client.post(f"/api/bookings/{booking_id}/cancel")
        assert cancel.status_code == 200

        second = user_client.post(
            f"/api/events/{event.id}/book", {"tickets": 3}, format="json"
        )

        assert second.status_code == 201
        event.refresh_from_db()
        assert event.seats_available == 7
        assert Booking.objects.filter(
            user=user, event=event, status=Booking.Status.CONFIRMED
        ).count() == 1

    def test_get_on_cancel_url_returns_405(self, user_client, user):
        event = create_event(seats_available=7)
        booking = create_booking(user, event)

        response = user_client.get(cancel_url(booking))

        assert response.status_code == 405
