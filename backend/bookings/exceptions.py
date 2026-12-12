class BookingError(Exception):
    """Base class for booking domain errors."""


class EventNotFoundError(BookingError):
    """Raised when the requested event does not exist."""


class InvalidTicketsError(BookingError):
    """Raised when the requested ticket count is invalid."""


class InsufficientSeatsError(BookingError):
    """Raised when not enough seats remain for the request."""


class EventNotBookableError(BookingError):
    """Raised when an event can no longer be booked."""
