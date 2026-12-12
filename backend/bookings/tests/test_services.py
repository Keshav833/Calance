from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

import pytest
from django.utils import timezone

from bookings.exceptions import (
    EventNotBookableError,
    EventNotFoundError,
    InsufficientSeatsError,
    InvalidTicketsError,
)
from bookings.models import Booking
from bookings.services import book_tickets
from events.models import Event

pytestmark = pytest.mark.django_db


def create_event(**overrides):
    """Create an Event with sensible defaults for service tests."""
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


class TestBookTicketsSuccess:
    def test_creates_confirmed_booking_and_decrements_seats(self, user):
        event = create_event(seats_available=10, price=Decimal("9.99"))

        booking = book_tickets(user, event.id, 2)

        assert booking.user == user
        assert booking.event == event
        assert booking.tickets == 2
        assert booking.status == Booking.Status.CONFIRMED
        assert booking.total_price == Decimal("19.98")
        assert Booking.objects.count() == 1

        event.refresh_from_db()
        assert event.seats_available == 8

    def test_total_price_snapshots_event_price(self, user):
        event = create_event(seats_available=10, price=Decimal("499.50"))

        booking = book_tickets(user, event.id, 3)

        assert booking.total_price == Decimal("1498.50")

        event.price = Decimal("1.00")
        event.save(update_fields=["price"])
        booking.refresh_from_db()

        assert booking.total_price == Decimal("1498.50")

    def test_booking_exact_remaining_seats_then_next_raises(self, user):
        event = create_event(seats_available=2)

        book_tickets(user, event.id, 2)
        event.refresh_from_db()
        assert event.seats_available == 0

        with pytest.raises(InsufficientSeatsError):
            book_tickets(user, event.id, 1)

        event.refresh_from_db()
        assert event.seats_available == 0
        assert Booking.objects.count() == 1


class TestBookTicketsInvalidTickets:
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
            "none",
            "true",
            "false",
        ],
    )
    def test_invalid_tickets_raise_and_change_nothing(self, user, tickets):
        event = create_event(seats_available=10)

        with pytest.raises(InvalidTicketsError):
            book_tickets(user, event.id, tickets)

        assert Booking.objects.count() == 0
        event.refresh_from_db()
        assert event.seats_available == 10


class TestBookTicketsRules:
    def test_nonexistent_event_raises_not_found(self, user):
        with pytest.raises(EventNotFoundError):
            book_tickets(user, 999999, 1)

        assert Booking.objects.count() == 0

    def test_past_event_raises_not_bookable(self, user):
        event = create_event(
            starts_at=timezone.now() - timedelta(days=1),
            seats_available=10,
        )

        with pytest.raises(EventNotBookableError):
            book_tickets(user, event.id, 1)

        event.refresh_from_db()
        assert event.seats_available == 10
        assert Booking.objects.count() == 0

    def test_event_starting_now_raises_not_bookable(self, user):
        now = timezone.now()
        event = create_event(starts_at=now, seats_available=10)

        with patch("bookings.services.timezone.now", return_value=now):
            with pytest.raises(EventNotBookableError):
                book_tickets(user, event.id, 1)

        event.refresh_from_db()
        assert event.seats_available == 10
        assert Booking.objects.count() == 0

    def test_tickets_exceeding_seats_raises_insufficient(self, user):
        event = create_event(seats_available=5)

        with pytest.raises(InsufficientSeatsError):
            book_tickets(user, event.id, 6)

        event.refresh_from_db()
        assert event.seats_available == 5
        assert Booking.objects.count() == 0

    def test_huge_ticket_count_raises_insufficient_not_db_error(self, user):
        event = create_event(seats_available=10)

        with pytest.raises(InsufficientSeatsError):
            book_tickets(user, event.id, 10**12)

        event.refresh_from_db()
        assert event.seats_available == 10
        assert Booking.objects.count() == 0

    def test_sold_out_event_raises_insufficient(self, user):
        event = create_event(seats_available=0)

        with pytest.raises(InsufficientSeatsError):
            book_tickets(user, event.id, 1)

        assert Booking.objects.count() == 0


class TestBookTicketsCheckOrder:
    def test_invalid_tickets_with_nonexistent_event_raises_invalid_tickets(self, user):
        with pytest.raises(InvalidTicketsError):
            book_tickets(user, 999999, 0)

        assert Booking.objects.count() == 0

    def test_past_event_with_too_many_tickets_raises_not_bookable(self, user):
        event = create_event(
            starts_at=timezone.now() - timedelta(days=1),
            seats_available=1,
        )

        with pytest.raises(EventNotBookableError):
            book_tickets(user, event.id, 5)

        event.refresh_from_db()
        assert event.seats_available == 1
        assert Booking.objects.count() == 0
