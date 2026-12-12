from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone


class Category(models.TextChoices):
    """Allowed event categories."""

    CONCERT = "concert", "Concert"
    CONFERENCE = "conference", "Conference"
    SPORTS = "sports", "Sports"
    THEATRE = "theatre", "Theatre"


class EventQuerySet(models.QuerySet):
    """Custom queryset for events."""

    def upcoming(self):
        """Return only events that have not started yet."""
        return self.filter(starts_at__gt=timezone.now())


class EventManager(models.Manager.from_queryset(EventQuerySet)):
    """Manager exposing EventQuerySet methods."""


class Event(models.Model):
    """An event that users can book tickets for."""

    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=200)
    venue = models.CharField(max_length=200)
    category = models.CharField(max_length=20, choices=Category.choices)
    starts_at = models.DateTimeField()
    price = models.DecimalField(
        max_digits=10, decimal_places=2, validators=[MinValueValidator(0)]
    )
    seats_available = models.PositiveIntegerField()

    objects = EventManager()

    def __str__(self):
        return f"{self.name} ({self.code})"
