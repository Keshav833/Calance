from datetime import datetime, timedelta, timezone as dt_timezone
from decimal import Decimal
from unittest.mock import patch

import pytest
from django.utils import timezone

from bookings.models import Booking
from events.models import Event

pytestmark = pytest.mark.django_db


def create_event(**overrides):
    """Create an Event with sensible defaults for can_be_cancelled tests."""
    data = {
        "code": "EVT-1",
        "name": "Event",
        "venue": "Hall",
        "category": "concert",
        "starts_at": datetime(2030, 1, 1, 20, 0, tzinfo=dt_timezone.utc),
        "price": "9.99",
        "seats_available": 10,
    }
    data.update(overrides)
    return Event.objects.create(**data)


def create_booking(user, event, status=Booking.Status.CONFIRMED):
    return Booking.objects.create(
        user=user,
        event=event,
        tickets=1,
        total_price=Decimal("9.99"),
        status=status,
    )


class TestCanBeCancelled:
    def test_confirmed_future_event_can_be_cancelled(self, user):
        event = create_event()
        booking = create_booking(user, event)

        assert booking.can_be_cancelled is True

    def test_cancelled_future_event_cannot_be_cancelled(self, user):
        event = create_event()
        booking = create_booking(user, event, status=Booking.Status.CANCELLED)

        assert booking.can_be_cancelled is False

    def test_confirmed_event_starting_now_cannot_be_cancelled(self, user):
        now = timezone.now()
        event = create_event(starts_at=now)
        booking = create_booking(user, event)

        with patch("bookings.models.timezone.now", return_value=now):
            assert booking.can_be_cancelled is False

    def test_confirmed_started_event_cannot_be_cancelled(self, user):
        event = create_event(
            starts_at=datetime(2000, 1, 1, 0, 0, tzinfo=dt_timezone.utc)
        )
        booking = create_booking(user, event)

        assert booking.can_be_cancelled is False
