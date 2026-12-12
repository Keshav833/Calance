import pytest

pytestmark = pytest.mark.django_db

ME_URL = "/api/auth/me"


class TestMeEndpoint:
    def test_unauthenticated_returns_401(self, anon_client):
        response = anon_client.get(ME_URL)

        assert response.status_code == 401

    def test_regular_user_gets_profile_without_password(self, user_client, user):
        response = user_client.get(ME_URL)

        assert response.status_code == 200
        assert set(response.data.keys()) == {"id", "username", "email", "is_staff"}
        assert response.data["id"] == user.id
        assert response.data["username"] == user.username
        assert response.data["email"] == user.email
        assert response.data["is_staff"] is False
        assert "password" not in response.data

    def test_admin_gets_is_staff_true(self, admin_client, admin):
        response = admin_client.get(ME_URL)

        assert response.status_code == 200
        assert response.data["id"] == admin.id
        assert response.data["is_staff"] is True
        assert set(response.data.keys()) == {"id", "username", "email", "is_staff"}
