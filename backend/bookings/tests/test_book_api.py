from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from bookings.models import Booking
from events.models import Event

pytestmark = pytest.mark.django_db


def create_event(**overrides):
    """Create an Event with sensible defaults for booking API tests."""
    data = {
        "code": "EVT-1",
        "name": "Event",
        "venue": "Hall",
        "category": "concert",
        "starts_at": timezone.now() + timedelta(days=7),
        "price": Decimal("9.99"),
        "seats_available": 10,
    }
    data.update(overrides)
    return Event.objects.create(**data)


def book_url(event):
    return f"/api/events/{event.id}/book"


class TestBookTicketsApi:
    def test_unauthenticated_returns_401_and_creates_no_booking(
        self, anon_client, user
    ):
        event = create_event()

        response = anon_client.post(book_url(event), {"tickets": 1}, format="json")

        assert response.status_code == 401
        assert Booking.objects.count() == 0

    def test_success_returns_201_and_creates_booking(
        self, user_client, user
    ):
        event = create_event(seats_available=10, price=Decimal("499.50"))

        response = user_client.post(
            book_url(event), {"tickets": 3}, format="json"
        )

        assert response.status_code == 201
        assert response.data["id"] is not None
        assert response.data["event"] == {"id": event.id, "name": event.name}
        assert response.data["tickets"] == 3
        assert response.data["total_price"] == "1498.50"
        assert response.data["status"] == "confirmed"
        assert response.data["booked_at"] is not None

        booking = Booking.objects.get(user=user, event=event)
        assert booking.tickets == 3
        assert booking.total_price == Decimal("1498.50")
        assert booking.status == Booking.Status.CONFIRMED

        event.refresh_from_db()
        assert event.seats_available == 7

    @pytest.mark.parametrize(
        "tickets",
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
    def test_invalid_ticket_values_return_400_with_tickets_key(
        self, user_client, tickets
    ):
        event = create_event(seats_available=10)

        response = user_client.post(
            book_url(event), {"tickets": tickets}, format="json"
        )

        assert response.status_code == 400
        assert "tickets" in response.data
        assert Booking.objects.count() == 0

    def test_missing_tickets_key_returns_400_with_tickets_key(self, user_client):
        event = create_event()

        response = user_client.post(
            book_url(event), {"quantity": 2}, format="json"
        )

        assert response.status_code == 400
        assert "tickets" in response.data
        assert Booking.objects.count() == 0

    def test_empty_body_returns_400(self, user_client):
        event = create_event()

        response = user_client.post(book_url(event), data={}, format="json")

        assert response.status_code == 400
        assert "tickets" in response.data
        assert Booking.objects.count() == 0

    def test_unknown_event_returns_404_detail(self, user_client):
        response = user_client.post(
            "/api/events/999999/book", {"tickets": 1}, format="json"
        )

        assert response.status_code == 404
        assert response.data["detail"] == "Event not found."
        assert Booking.objects.count() == 0

    def test_tickets_exceeding_seats_returns_400_and_keeps_seats(
        self, user_client
    ):
        event = create_event(seats_available=5)

        response = user_client.post(
            book_url(event), {"tickets": 6}, format="json"
        )

        assert response.status_code == 400
        assert response.data["detail"] == "Not enough seats available."
        assert Booking.objects.count() == 0

        event.refresh_from_db()
        assert event.seats_available == 5

    def test_huge_ticket_count_returns_400_not_500(self, user_client):
        event = create_event(seats_available=10)

        response = user_client.post(
            book_url(event), {"tickets": 10**12}, format="json"
        )

        assert response.status_code == 400
        assert Booking.objects.count() == 0

        event.refresh_from_db()
        assert event.seats_available == 10

    def test_past_event_returns_400_and_keeps_seats(self, user_client):
        event = create_event(
            starts_at=timezone.now() - timedelta(days=1),
            seats_available=10,
        )

        response = user_client.post(
            book_url(event), {"tickets": 1}, format="json"
        )

        assert response.status_code == 400
        assert (
            response.data["detail"]
            == "This event is no longer available for booking."
        )
        assert Booking.objects.count() == 0

        event.refresh_from_db()
        assert event.seats_available == 10

    def test_sold_out_event_returns_400(self, user_client):
        event = create_event(seats_available=0)

        response = user_client.post(
            book_url(event), {"tickets": 1}, format="json"
        )

        assert response.status_code == 400
        assert Booking.objects.count() == 0

    def test_booking_exact_remaining_seats_returns_201_and_seats_zero(
        self, user_client
    ):
        event = create_event(seats_available=2)

        response = user_client.post(
            book_url(event), {"tickets": 2}, format="json"
        )

        assert response.status_code == 201
        event.refresh_from_db()
        assert event.seats_available == 0
        assert Booking.objects.count() == 1

    def test_total_price_snapshot_survives_event_price_change(
        self, user_client
    ):
        event = create_event(seats_available=10, price=Decimal("499.50"))

        response = user_client.post(
            book_url(event), {"tickets": 3}, format="json"
        )
        assert response.status_code == 201

        event.price = Decimal("1.00")
        event.save(update_fields=["price"])

        booking = Booking.objects.get(event=event)
        booking.refresh_from_db()
        assert booking.total_price == Decimal("1498.50")

    def test_admin_can_book(self, admin_client):
        event = create_event(seats_available=10)

        response = admin_client.post(
            book_url(event), {"tickets": 1}, format="json"
        )

        assert response.status_code == 201
        assert Booking.objects.count() == 1

    def test_existing_event_endpoints_are_unaffected(
        self, user_client, admin_client
    ):
        event = create_event()

        list_response = user_client.get("/api/events")
        assert list_response.status_code == 200

        create_response = admin_client.post(
            "/api/events",
            {
                "code": "EVT-2",
                "name": "Another Event",
                "venue": "Arena",
                "category": "sports",
                "starts_at": (timezone.now() + timedelta(days=10)).isoformat(),
                "price": "25.00",
                "seats_available": 50,
            },
            format="json",
        )
        assert create_response.status_code == 201
