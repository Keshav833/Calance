class EventsError(Exception):
    """Base class for event domain errors."""


class EventNotFoundError(EventsError):
    """Raised when the requested event does not exist."""


class InvalidSeatsError(EventsError):
    """Raised when the requested seat count is invalid."""
