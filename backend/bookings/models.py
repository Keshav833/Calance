from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone
from events.models import Event


class Booking(models.Model):
    """A user's reservation of tickets for an event."""

    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    tickets = models.PositiveIntegerField()
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.CONFIRMED,
    )
    booked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-booked_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(tickets__gte=1),
                name="bookings_tickets_gte_1",
            )
        ]

    @property
    def can_be_cancelled(self):
        """Return True when the booking can still be cancelled."""
        return (
            self.status == self.Status.CONFIRMED
            and self.event.starts_at > timezone.now()
        )

    def __str__(self):
        return f"Booking {self.pk} for {self.event} ({self.tickets} tickets)"
