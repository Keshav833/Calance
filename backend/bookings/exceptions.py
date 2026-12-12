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


class BookingNotFoundError(BookingError):
    """Raised when the booking does not exist or belongs to someone else."""


class BookingAlreadyCancelledError(BookingError):
    """Raised when cancelling a booking that is already cancelled."""


class EventAlreadyStartedError(BookingError):
    """Raised when the event has already started."""
