import pytest
from rest_framework.exceptions import APIException

from bookings.exceptions import (
    BookingError,
    EventNotBookableError,
    EventNotFoundError,
    InsufficientSeatsError,
    InvalidTicketsError,
)


class TestBookingExceptions:
    @pytest.mark.parametrize(
        "exception_cls",
        [
            EventNotFoundError,
            InvalidTicketsError,
            InsufficientSeatsError,
            EventNotBookableError,
        ],
    )
    def test_domain_errors_subclass_booking_error(self, exception_cls):
        assert issubclass(exception_cls, BookingError)

    def test_booking_error_is_a_plain_exception(self):
        assert issubclass(BookingError, Exception)
        assert not issubclass(BookingError, APIException)
