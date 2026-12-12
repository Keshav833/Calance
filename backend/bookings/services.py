from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from bookings.exceptions import (
    BookingAlreadyCancelledError,
    BookingNotFoundError,
    EventAlreadyStartedError,
    EventNotBookableError,
    EventNotFoundError,
    InsufficientSeatsError,
    InvalidTicketsError,
)
from bookings.models import Booking
from events.models import Event


def book_tickets(user, event_id, tickets):
    """Book tickets for a user while enforcing booking rules atomically."""
    _validate_tickets(tickets)

    with transaction.atomic():
        try:
            # Row locking is effective on PostgreSQL; SQLite ignores it.
            event = Event.objects.select_for_update().get(pk=event_id)
        except Event.DoesNotExist:
            raise EventNotFoundError("Event not found.")

        if event.starts_at <= timezone.now():
            raise EventNotBookableError(
                "This event is no longer available for booking."
            )

        if tickets > event.seats_available:
            raise InsufficientSeatsError("Not enough seats available.")

        event.seats_available -= tickets
        event.save(update_fields=["seats_available"])

        total_price = (event.price * tickets).quantize(Decimal("0.01"))
        return Booking.objects.create(
            user=user,
            event=event,
            tickets=tickets,
            total_price=total_price,
            status=Booking.Status.CONFIRMED,
        )


def cancel_booking(user, booking_id):
    """Cancel a user's booking and restore its seats atomically."""
    with transaction.atomic():
        try:
            # Row locking is effective on PostgreSQL; SQLite ignores it.
            booking = Booking.objects.select_for_update().get(
                pk=booking_id, user=user
            )
        except Booking.DoesNotExist:
            raise BookingNotFoundError("Booking not found.")

        if booking.status == Booking.Status.CANCELLED:
            raise BookingAlreadyCancelledError(
                "This booking has already been cancelled."
            )

        try:
            # Row locking is effective on PostgreSQL; SQLite ignores it.
            event = Event.objects.select_for_update().get(pk=booking.event_id)
        except Event.DoesNotExist:
            raise EventNotFoundError("Event not found.")
        booking.event = event

        # Status is confirmed here, so can_be_cancelled is False only when the event started.
        if not booking.can_be_cancelled:
            raise EventAlreadyStartedError(
                "This event has already started, so the booking can no longer be cancelled."
            )

        booking.status = Booking.Status.CANCELLED
        booking.save(update_fields=["status"])
        event.seats_available += booking.tickets
        event.save(update_fields=["seats_available"])
        return booking


def _validate_tickets(tickets):
    """Ensure tickets is a strict positive integer."""
    if isinstance(tickets, bool) or not isinstance(tickets, int) or tickets < 1:
        raise InvalidTicketsError("Tickets must be a positive integer.")
