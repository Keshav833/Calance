from datetime import datetime, timezone as dt_timezone
from decimal import Decimal

import pytest
from django.db import IntegrityError, transaction

from bookings.models import Booking
from events.models import Event

pytestmark = pytest.mark.django_db


def create_event(**overrides):
    """Create an Event with sensible defaults for model tests."""
    data = {
        "code": "EVT-1",
        "name": "Event",
        "venue": "Hall",
        "category": Event.Category.CONCERT,
        "starts_at": datetime(2030, 1, 1, 20, 0, tzinfo=dt_timezone.utc),
        "price": Decimal("9.99"),
        "seats_available": 10,
    }
    data.update(overrides)
    return Event.objects.create(**data)


class TestBookingModel:
    def test_stores_booking_fields(self, user):
        event = create_event()
        booking = Booking.objects.create(
            user=user,
            event=event,
            tickets=2,
            total_price=Decimal("19.98"),
            status=Booking.Status.CONFIRMED,
        )
        booking.refresh_from_db()

        assert booking.user == user
        assert booking.event == event
        assert booking.tickets == 2
        assert booking.total_price == Decimal("19.98")
        assert booking.status == Booking.Status.CONFIRMED
        assert booking.booked_at is not None

    def test_status_defaults_to_confirmed(self, user):
        event = create_event()
        booking = Booking.objects.create(
            user=user,
            event=event,
            tickets=1,
            total_price=Decimal("9.99"),
        )

        assert booking.status == "confirmed"

    def test_event_bookings_related_name(self, user):
        event = create_event()
        booking = Booking.objects.create(
            user=user,
            event=event,
            tickets=1,
            total_price=Decimal("9.99"),
        )

        assert list(event.bookings.all()) == [booking]

    def test_deleting_event_cascades_bookings(self, user):
        event = create_event()
        booking = Booking.objects.create(
            user=user,
            event=event,
            tickets=1,
            total_price=Decimal("9.99"),
        )

        event.delete()

        assert not Booking.objects.filter(pk=booking.pk).exists()

    def test_tickets_check_constraint_rejects_zero(self, user):
        event = create_event()

        with pytest.raises(IntegrityError):
            with transaction.atomic():
                Booking.objects.create(
                    user=user,
                    event=event,
                    tickets=0,
                    total_price=Decimal("0.00"),
                )
