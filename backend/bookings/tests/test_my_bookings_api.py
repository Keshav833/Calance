from datetime import datetime, timedelta, timezone as dt_timezone
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.utils.dateparse import parse_datetime

from bookings.models import Booking
from events.models import Event

pytestmark = pytest.mark.django_db

MY_BOOKINGS_URL = "/api/bookings/me"


def create_event(**overrides):
    """Create an Event with sensible defaults for my-bookings tests."""
    data = {
        "code": "EVT-1",
        "name": "Event",
        "venue": "Hall",
        "category": "concert",
        "starts_at": datetime(2030, 1, 1, 20, 0, tzinfo=dt_timezone.utc),
        "price": "499.50",
        "seats_available": 10,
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


class TestMyBookingsApi:
    def test_unauthenticated_returns_401(self, anon_client):
        response = anon_client.get(MY_BOOKINGS_URL)

        assert response.status_code == 401

    def test_empty_bookings_returns_200_empty_list(self, user_client):
        response = user_client.get(MY_BOOKINGS_URL)

        assert response.status_code == 200
        assert response.data == []

    def test_returns_only_the_users_own_bookings(self, user_client, user):
        other_user = get_user_model().objects.create_user(
            username="other-user",
            email="other@example.com",
            password="password123",
        )
        event = create_event()
        mine = create_booking(user, event)
        create_booking(other_user, event)

        response = user_client.get(MY_BOOKINGS_URL)

        assert response.status_code == 200
        assert [item["id"] for item in response.data] == [mine.id]

    def test_admin_sees_only_their_own_bookings(
        self, admin_client, admin, user
    ):
        event = create_event()
        admin_booking = create_booking(admin, event)
        create_booking(user, event)

        response = admin_client.get(MY_BOOKINGS_URL)

        assert response.status_code == 200
        assert [item["id"] for item in response.data] == [admin_booking.id]

    def test_ordered_newest_first_with_id_tiebreak(self, user_client, user):
        event = create_event()
        oldest = create_booking(user, event)
        middle = create_booking(user, event)
        newest = create_booking(user, event)

        now = timezone.now()
        Booking.objects.filter(pk=oldest.pk).update(
            booked_at=now - timedelta(days=3)
        )
        Booking.objects.filter(pk=middle.pk).update(
            booked_at=now - timedelta(days=1)
        )
        Booking.objects.filter(pk=newest.pk).update(
            booked_at=now - timedelta(days=1)
        )

        response = user_client.get(MY_BOOKINGS_URL)

        assert response.status_code == 200
        assert [item["id"] for item in response.data] == [
            newest.id,
            middle.id,
            oldest.id,
        ]

    def test_response_item_shape_and_values(self, user_client, user):
        event = create_event()
        booking = create_booking(user, event)

        response = user_client.get(MY_BOOKINGS_URL)

        assert response.status_code == 200
        item = response.data[0]
        assert item["id"] == booking.id
        assert item["event"]["id"] == event.id
        assert item["event"]["name"] == event.name
        assert item["event"]["venue"] == event.venue
        assert parse_datetime(item["event"]["starts_at"]) == event.starts_at
        assert item["tickets"] == 3
        assert item["total_price"] == "1498.50"
        assert item["status"] == "confirmed"
        assert item["booked_at"] is not None
        assert item["can_cancel"] is True

    def test_cancelled_booking_is_listed_and_cannot_be_cancelled(
        self, user_client, user
    ):
        event = create_event()
        cancelled = create_booking(
            user, event, status=Booking.Status.CANCELLED
        )

        response = user_client.get(MY_BOOKINGS_URL)

        assert response.status_code == 200
        item = response.data[0]
        assert item["id"] == cancelled.id
        assert item["status"] == "cancelled"
        assert item["can_cancel"] is False

    def test_booking_for_started_event_cannot_be_cancelled(
        self, user_client, user
    ):
        event = create_event()
        booking = create_booking(user, event)
        Event.objects.filter(pk=event.pk).update(
            starts_at=timezone.now() - timedelta(hours=1)
        )

        response = user_client.get(MY_BOOKINGS_URL)

        assert response.status_code == 200
        item = response.data[0]
        assert item["id"] == booking.id
        assert item["can_cancel"] is False

    def test_no_n_plus_one_queries(
        self, user_client, user, django_assert_max_num_queries
    ):
        event = create_event()
        for _ in range(5):
            create_booking(user, event)

        with django_assert_max_num_queries(3):
            response = user_client.get(MY_BOOKINGS_URL)

        assert response.status_code == 200
        assert len(response.data) == 5

    def test_book_endpoint_response_shape_is_unchanged(self, user_client):
        event = create_event(seats_available=10)

        response = user_client.post(
            f"/api/events/{event.id}/book", {"tickets": 1}, format="json"
        )

        assert response.status_code == 201
        assert set(response.data.keys()) == {
            "id",
            "event",
            "tickets",
            "total_price",
            "status",
            "booked_at",
        }
