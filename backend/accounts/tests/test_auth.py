import pytest
from rest_framework.test import APIClient

from accounts.models import User

pytestmark = pytest.mark.django_db

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"

VALID_REGISTRATION = {
    "username": "keshu",
    "email": "keshu@example.com",
    "password": "StrongPass#123",
}


@pytest.fixture
def client():
    return APIClient()


class TestRegister:
    def test_creates_user_and_returns_201(self, client):
        response = client.post(REGISTER_URL, VALID_REGISTRATION, format="json")

        assert response.status_code == 201
        assert User.objects.filter(email=VALID_REGISTRATION["email"]).exists()

    def test_returns_user_without_password(self, client):
        response = client.post(REGISTER_URL, VALID_REGISTRATION, format="json")

        assert response.status_code == 201
        assert "password" not in response.data
        assert VALID_REGISTRATION["password"] not in response.content.decode()

    def test_stores_password_hashed(self, client):
        client.post(REGISTER_URL, VALID_REGISTRATION, format="json")

        user = User.objects.get(username=VALID_REGISTRATION["username"])
        assert user.password != VALID_REGISTRATION["password"]
        assert user.check_password(VALID_REGISTRATION["password"])

    def test_rejects_duplicate_email(self, client):
        client.post(REGISTER_URL, VALID_REGISTRATION, format="json")
        payload = {
            **VALID_REGISTRATION,
            "username": "other-user",
            "email": VALID_REGISTRATION["email"],
        }

        response = client.post(REGISTER_URL, payload, format="json")

        assert response.status_code == 400
        assert "email" in response.data
        assert User.objects.filter(email=VALID_REGISTRATION["email"]).count() == 1

    def test_rejects_missing_required_fields(self, client):
        response = client.post(REGISTER_URL, {"username": "keshu"}, format="json")

        assert response.status_code == 400

    def test_rejects_weak_password(self, client):
        payload = {**VALID_REGISTRATION, "password": "123"}

        response = client.post(REGISTER_URL, payload, format="json")

        assert response.status_code == 400
        assert "password" in response.data

    def test_ignores_privileged_fields(self, client):
        payload = {
            **VALID_REGISTRATION,
            "is_staff": True,
            "is_superuser": True,
        }

        client.post(REGISTER_URL, payload, format="json")

        user = User.objects.get(username=VALID_REGISTRATION["username"])
        assert user.is_staff is False
        assert user.is_superuser is False


class TestLogin:
    @pytest.fixture(autouse=True)
    def user(self):
        return User.objects.create_user(**VALID_REGISTRATION)

    def test_returns_access_and_refresh_tokens(self, client):
        credentials = {
            "username": VALID_REGISTRATION["username"],
            "password": VALID_REGISTRATION["password"],
        }

        response = client.post(LOGIN_URL, credentials, format="json")

        assert response.status_code == 200
        assert "access" in response.data
        assert "refresh" in response.data
        assert "password" not in response.data

    def test_rejects_wrong_password(self, client):
        response = client.post(
            LOGIN_URL,
            {
                "username": VALID_REGISTRATION["username"],
                "password": "wrong-password",
            },
            format="json",
        )

        assert response.status_code == 401

    def test_rejects_unknown_user(self, client):
        response = client.post(
            LOGIN_URL,
            {"username": "missing-user", "password": "whatever-password"},
            format="json",
        )

        assert response.status_code == 401
