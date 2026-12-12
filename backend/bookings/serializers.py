from rest_framework import serializers

from bookings.models import Booking
from events.models import Event


class BookingEventSerializer(serializers.ModelSerializer):
    """Read-only brief representation of an event on a booking."""

    class Meta:
        model = Event
        fields = ["id", "name"]


class BookingSerializer(serializers.ModelSerializer):
    """Serialize a booking for API responses."""

    event = BookingEventSerializer(read_only=True)

    class Meta:
        model = Booking
        fields = ["id", "event", "tickets", "total_price", "status", "booked_at"]


class BookingListEventSerializer(serializers.ModelSerializer):
    """Read-only event details for the bookings list."""

    class Meta:
        model = Event
        fields = ["id", "name", "venue", "starts_at"]


class BookingListSerializer(serializers.ModelSerializer):
    """Serialize a booking for the user's bookings list."""

    event = BookingListEventSerializer(read_only=True)
    can_cancel = serializers.BooleanField(
        source="can_be_cancelled", read_only=True
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "event",
            "tickets",
            "total_price",
            "status",
            "booked_at",
            "can_cancel",
        ]
