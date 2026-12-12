import pytest
from rest_framework.exceptions import APIException

from events.exceptions import EventsError, EventNotFoundError, InvalidSeatsError
from events.models import Event
from events.services import add_seats

pytestmark = pytest.mark.django_db


def create_event(**overrides):
    """Create an Event with sensible defaults for add-seats tests."""
    data = {
        "code": "EVT-1",
        "name": "Event",
        "venue": "Hall",
        "category": "concert",
        "starts_at": "2030-01-01T20:00:00Z",
        "price": "9.99",
        "seats_available": 10,
    }
    data.update(overrides)
    return Event.objects.create(**data)


class TestAddSeatsService:
    def test_add_seats_increases_seats_available(self):
        event = create_event(seats_available=10)

        updated = add_seats(event.id, 50)

        assert updated.seats_available == 60
        event.refresh_from_db()
        assert event.seats_available == 60

    def test_sequential_adds_accumulate(self):
        event = create_event(seats_available=10)

        add_seats(event.id, 5)
        add_seats(event.id, 7)

        event.refresh_from_db()
        assert event.seats_available == 22

    def test_add_to_sold_out_event(self):
        event = create_event(seats_available=0)

        updated = add_seats(event.id, 3)

        assert updated.seats_available == 3

    @pytest.mark.parametrize(
        "seats",
        [0, -1, 1.5, 2.0, "2", "abc", None, True, False],
        ids=[
            "zero",
            "negative",
            "float_fraction",
            "float_whole",
            "numeric_string",
            "non_numeric_string",
            "none",
            "true",
            "false",
        ],
    )
    def test_invalid_seats_raise_and_keep_seats_available(self, seats):
        event = create_event(seats_available=10)

        with pytest.raises(InvalidSeatsError):
            add_seats(event.id, seats)

        event.refresh_from_db()
        assert event.seats_available == 10

    def test_seats_pushing_past_integer_limit_raise_invalid(self):
        event = create_event(seats_available=10)

        with pytest.raises(InvalidSeatsError):
            add_seats(event.id, 2147483647)

        event.refresh_from_db()
        assert event.seats_available == 10

    def test_nonexistent_event_raises_not_found(self):
        with pytest.raises(EventNotFoundError):
            add_seats(999999, 1)


class TestEventsExceptions:
    @pytest.mark.parametrize(
        "exception_cls",
        [EventNotFoundError, InvalidSeatsError],
    )
    def test_domain_errors_subclass_events_error(self, exception_cls):
        assert issubclass(exception_cls, EventsError)

    def test_events_error_is_a_plain_exception(self):
        assert issubclass(EventsError, Exception)
        assert not issubclass(EventsError, APIException)
