from django.db import transaction

from .exceptions import EventNotFoundError, InvalidSeatsError
from .models import Event

MAX_SEATS_AVAILABLE = 2147483647


def add_seats(event_id, seats):
    """Increase an event's available seats atomically."""
    _validate_seats(seats)

    with transaction.atomic():
        try:
            # Row locking is effective on PostgreSQL; SQLite ignores it.
            event = Event.objects.select_for_update().get(pk=event_id)
        except Event.DoesNotExist:
            raise EventNotFoundError("Event not found.")

        new_total = event.seats_available + seats
        if new_total > MAX_SEATS_AVAILABLE:
            raise InvalidSeatsError(
                "Seats cannot exceed the maximum allowed value."
            )

        event.seats_available = new_total
        event.save(update_fields=["seats_available"])
        return event


def _validate_seats(seats):
    """Ensure seats is a strict positive integer."""
    if isinstance(seats, bool) or not isinstance(seats, int) or seats < 1:
        raise InvalidSeatsError("Seats must be a positive integer.")
