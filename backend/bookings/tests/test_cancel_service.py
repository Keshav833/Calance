from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.exceptions import APIException

from bookings.exceptions import (
    BookingAlreadyCancelledError,
    BookingError,
    BookingNotFoundError,
    EventAlreadyStartedError,
)
from bookings.models import Booking
from bookings.services import book_tickets, cancel_booking
from events.models import Event

pytestmark = pytest.mark.django_db


def create_event(**overrides):
    """Create an Event with sensible defaults for cancel tests."""
    data = {
        "code": "EVT-1",
        "name": "Event",
        "venue": "Hall",
        "category": "concert",
        "starts_at": timezone.now() + timedelta(days=7),
        "price": Decimal("9.99"),
        "seats_available": 7,
    }
    data.update(overrides)
    return Event.objects.create(**data)


def create_booking(user, event, **overrides):
    data = {
        "user": user,
        "event": event,
        "tickets": 3,
        "total_price": Decimal("29.97"),
        "status": Booking.Status.CONFIRMED,
    }
    data.update(overrides)
    return Booking.objects.create(**data)


def create_other_user():
    return get_user_model().objects.create_user(
        username="other-user",
        email="other@example.com",
        password="password123",
    )


class TestCancelBookingService:
    def test_success_cancels_and_restores_seats(self, user):
        event = create_event(seats_available=7)
        booking = create_booking(user, event)

        updated = cancel_booking(user, booking.id)

        assert updated.status == Booking.Status.CANCELLED
        assert Booking.objects.filter(pk=booking.pk).exists()
        event.refresh_from_db()
        assert event.seats_available == 10

    def test_full_book_then_cancel_flow(self, user):
        event = create_event(seats_available=10)

        booking = book_tickets(user, event.id, 3)
        event.refresh_from_db()
        assert event.seats_available == 7

        cancel_booking(user, booking.id)
        event.refresh_from_db()
        assert event.seats_available == 10
        booking.refresh_from_db()
        assert booking.status == Booking.Status.CANCELLED

    def test_another_users_booking_raises_not_found(self, user):
        other_user = create_other_user()
        event = create_event(seats_available=7)
        booking = create_booking(other_user, event)

        with pytest.raises(BookingNotFoundError):
            cancel_booking(user, booking.id)

        booking.refresh_from_db()
        assert booking.status == Booking.Status.CONFIRMED
        event.refresh_from_db()
        assert event.seats_available == 7

    def test_nonexistent_booking_raises_not_found(self, user):
        with pytest.raises(BookingNotFoundError):
            cancel_booking(user, 999999)

    def test_already_cancelled_raises_and_does_not_restore_again(self, user):
        event = create_event(seats_available=10)
        booking = create_booking(
            user, event, status=Booking.Status.CANCELLED
        )

        with pytest.raises(BookingAlreadyCancelledError):
            cancel_booking(user, booking.id)

        event.refresh_from_db()
        assert event.seats_available == 10

    def test_started_event_raises_and_keeps_confirmed(self, user):
        event = create_event(
            starts_at=timezone.now() - timedelta(days=1),
            seats_available=7,
        )
        booking = create_booking(user, event)

        with pytest.raises(EventAlreadyStartedError):
            cancel_booking(user, booking.id)

        booking.refresh_from_db()
        assert booking.status == Booking.Status.CONFIRMED
        event.refresh_from_db()
        assert event.seats_available == 7

    def test_event_starting_now_raises_event_started(self, user):
        now = timezone.now()
        event = create_event(starts_at=now, seats_available=7)
        booking = create_booking(user, event)

        with patch("bookings.models.timezone.now", return_value=now):
            with pytest.raises(EventAlreadyStartedError):
                cancel_booking(user, booking.id)

    def test_other_users_cancelled_booking_returns_not_found(self, user):
        other_user = create_other_user()
        event = create_event(seats_available=10)
        booking = create_booking(
            other_user, event, status=Booking.Status.CANCELLED
        )

        with pytest.raises(BookingNotFoundError):
            cancel_booking(user, booking.id)

    def test_own_cancelled_booking_on_started_event_raises_already_cancelled(
        self, user
    ):
        event = create_event(
            starts_at=timezone.now() - timedelta(days=1),
            seats_available=10,
        )
        booking = create_booking(
            user, event, status=Booking.Status.CANCELLED
        )

        with pytest.raises(BookingAlreadyCancelledError):
            cancel_booking(user, booking.id)

    def test_cancelling_one_booking_does_not_affect_others(self, user):
        event_a = create_event(code="EVT-A", seats_available=7)
        booking_a = create_booking(user, event_a)
        event_b = create_event(code="EVT-B", seats_available=5)
        booking_b = create_booking(
            user, event_b, tickets=2, total_price=Decimal("19.98")
        )

        cancel_booking(user, booking_a.id)

        booking_b.refresh_from_db()
        assert booking_b.status == Booking.Status.CONFIRMED
        event_b.refresh_from_db()
        assert event_b.seats_available == 5
        event_a.refresh_from_db()
        assert event_a.seats_available == 10


class TestCancelExceptions:
    @pytest.mark.parametrize(
        "exception_cls",
        [
            BookingNotFoundError,
            BookingAlreadyCancelledError,
            EventAlreadyStartedError,
        ],
    )
    def test_new_errors_subclass_booking_error_and_are_plain(self, exception_cls):
        assert issubclass(exception_cls, BookingError)
        assert not issubclass(exception_cls, APIException)
