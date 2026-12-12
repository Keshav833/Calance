from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from events.models import Event

SEED_EVENTS = [
    {
        "code": "SEED-001",
        "name": "Neon Nights Concert",
        "venue": "Riverside Arena",
        "category": "concert",
        "days_ahead": 5,
        "price": "49.99",
        "seats_available": 120,
    },
    {
        "code": "SEED-002",
        "name": "Founders Summit",
        "venue": "Grand Convention Center",
        "category": "conference",
        "days_ahead": 12,
        "price": "199.00",
        "seats_available": 80,
    },
    {
        "code": "SEED-003",
        "name": "City Marathon",
        "venue": "Downtown Stadium",
        "category": "sports",
        "days_ahead": 20,
        "price": "0.00",
        "seats_available": 500,
    },
    {
        "code": "SEED-004",
        "name": "Midnight Ballet",
        "venue": "Opera House",
        "category": "theatre",
        "days_ahead": 8,
        "price": "75.00",
        "seats_available": 0,
    },
    {
        "code": "SEED-005",
        "name": "Jazz Under the Stars",
        "venue": "Lakeside Pavilion",
        "category": "concert",
        "days_ahead": 15,
        "price": "35.50",
        "seats_available": 200,
    },
    {
        "code": "SEED-006",
        "name": "Data & AI Forum",
        "venue": "Tech Campus Hall B",
        "category": "conference",
        "days_ahead": 30,
        "price": "150.00",
        "seats_available": 60,
    },
    {
        "code": "SEED-007",
        "name": "Championship Final",
        "venue": "National Stadium",
        "category": "sports",
        "days_ahead": 45,
        "price": "89.00",
        "seats_available": 1000,
    },
    {
        "code": "SEED-008",
        "name": "Shakespeare in the Park",
        "venue": "Central Gardens",
        "category": "theatre",
        "days_ahead": 25,
        "price": "25.00",
        "seats_available": 300,
    },
    {
        "code": "SEED-009",
        "name": "Indie Rock Showcase",
        "venue": "The Warehouse",
        "category": "concert",
        "days_ahead": 10,
        "price": "19.99",
        "seats_available": 150,
    },
    {
        "code": "SEED-010",
        "name": "Leadership Workshop",
        "venue": "Business Center",
        "category": "conference",
        "days_ahead": 60,
        "price": "120.00",
        "seats_available": 40,
    },
]


class Command(BaseCommand):
    """Seed demo users and events for local development."""

    help = (
        "Seed a demo admin and user plus 10 events. "
        "Dev defaults: --admin-password=admin-dev-password, "
        "--demo-password=demo-dev-password."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--admin-password",
            default="admin-dev-password",
            help="Password for the admin user (default: admin-dev-password). Dev only.",
        )
        parser.add_argument(
            "--demo-password",
            default="demo-dev-password",
            help="Password for the demo user (default: demo-dev-password). Dev only.",
        )

    def handle(self, *args, **options):
        user_model = get_user_model()
        with transaction.atomic():
            admin, admin_created = user_model.objects.get_or_create(
                username="admin",
                defaults={"email": "admin@example.com", "is_staff": True},
            )
            if admin_created:
                admin.set_password(options["admin_password"])
                admin.save(update_fields=["password"])

            demo, demo_created = user_model.objects.get_or_create(
                username="demo",
                defaults={"email": "demo@example.com", "is_staff": False},
            )
            if demo_created:
                demo.set_password(options["demo_password"])
                demo.save(update_fields=["password"])

            events_created = 0
            events_existed = 0
            now = timezone.now()
            for data in SEED_EVENTS:
                defaults = {
                    "name": data["name"],
                    "venue": data["venue"],
                    "category": data["category"],
                    "starts_at": now + timedelta(days=data["days_ahead"]),
                    "price": data["price"],
                    "seats_available": data["seats_available"],
                }
                _, created = Event.objects.get_or_create(
                    code=data["code"], defaults=defaults
                )
                if created:
                    events_created += 1
                else:
                    events_existed += 1

        users_created = int(admin_created) + int(demo_created)
        self.stdout.write(
            f"Seeded {users_created} users and {events_created} events "
            f"({events_existed} already existed)."
        )
