"""Shared pytest fixtures for API tests."""

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

PASSWORD = "StrongPass#123"


def _create_user(*, username, email, is_staff=False):
    """Create a user using the model's configured username field."""
    user_model = get_user_model()
    username_field = user_model.USERNAME_FIELD
    credentials = {"email": email, "password": PASSWORD}
    credentials[username_field] = email if username_field == "email" else username
    if is_staff:
        credentials["is_staff"] = True
    return user_model.objects.create_user(**credentials)


@pytest.fixture
def user(db):
    """Return a regular user."""
    return _create_user(username="regular-user", email="regular@example.com")


@pytest.fixture
def admin(db):
    """Return a staff user."""
    return _create_user(
        username="admin-user", email="admin@example.com", is_staff=True
    )


@pytest.fixture
def anon_client():
    """Return an unauthenticated API client."""
    return APIClient()


@pytest.fixture
def user_client(user):
    """Return an API client authenticated as a regular user."""
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def admin_client(admin):
    """Return an API client authenticated as a staff user."""
    client = APIClient()
    client.force_authenticate(user=admin)
    return client
