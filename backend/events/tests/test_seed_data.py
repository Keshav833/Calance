from io import StringIO

import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone

from events.models import Event

pytestmark = pytest.mark.django_db

DEFAULT_ADMIN_PASSWORD = "admin-dev-password"
DEFAULT_DEMO_PASSWORD = "demo-dev-password"


def run_seed(**options):
    return call_command("seed_data", **options)


class TestSeedDataUsers:
    def test_creates_admin_and_demo_users_with_hashed_passwords(self):
        run_seed()

        user_model = get_user_model()
        admin = user_model.objects.get(username="admin")
        demo = user_model.objects.get(username="demo")

        assert admin.email == "admin@example.com"
        assert admin.is_staff is True
        assert admin.check_password(DEFAULT_ADMIN_PASSWORD)
        assert admin.password != DEFAULT_ADMIN_PASSWORD
        assert DEFAULT_ADMIN_PASSWORD not in admin.password

        assert demo.email == "demo@example.com"
        assert demo.is_staff is False
        assert demo.check_password(DEFAULT_DEMO_PASSWORD)
        assert demo.password != DEFAULT_DEMO_PASSWORD
        assert DEFAULT_DEMO_PASSWORD not in demo.password

    def test_password_options_override_defaults(self):
        run_seed(admin_password="CustomAdmin#1", demo_password="CustomDemo#1")

        user_model = get_user_model()
        admin = user_model.objects.get(username="admin")
        demo = user_model.objects.get(username="demo")

        assert admin.check_password("CustomAdmin#1")
        assert not admin.check_password(DEFAULT_ADMIN_PASSWORD)
        assert demo.check_password("CustomDemo#1")
        assert not demo.check_password(DEFAULT_DEMO_PASSWORD)


class TestSeedDataEvents:
    def test_creates_ten_events_covering_all_rules(self):
        run_seed()

        events = Event.objects.all()
        assert events.count() == 10
        assert {event.category for event in events} == {
            "concert",
            "conference",
            "sports",
            "theatre",
        }
        assert all(event.starts_at > timezone.now() for event in events)
        assert len({event.code for event in events}) == 10
        assert any(event.price == 0 for event in events)
        assert any(event.price > 0 for event in events)
        assert sum(1 for event in events if event.seats_available == 0) == 1

    def test_is_idempotent_when_run_twice(self):
        run_seed()
        run_seed()

        assert get_user_model().objects.count() == 2
        assert Event.objects.count() == 10

    def test_second_run_does_not_reset_existing_event_seats(self):
        run_seed()
        event = Event.objects.order_by("code").first()
        event.seats_available = 3
        event.save(update_fields=["seats_available"])

        run_seed()

        event.refresh_from_db()
        assert event.seats_available == 3
        assert Event.objects.count() == 10


class TestSeedDataOutput:
    def test_prints_summary_to_stdout(self):
        out = StringIO()

        call_command("seed_data", stdout=out)
        output = out.getvalue()

        assert "10" in output
        assert "2" in output
