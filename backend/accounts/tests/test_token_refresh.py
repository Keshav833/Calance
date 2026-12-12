import pytest

pytestmark = pytest.mark.django_db

LOGIN_URL = "/api/auth/login"
REFRESH_URL = "/api/auth/token/refresh"
ME_URL = "/api/auth/me"
PASSWORD = "StrongPass#123"


def login(client, username="regular-user"):
    return client.post(
        LOGIN_URL,
        {"username": username, "password": PASSWORD},
        format="json",
    )


class TestTokenRefresh:
    def test_refresh_returns_access_that_works_on_me(self, anon_client, user):
        login_response = login(anon_client)
        assert login_response.status_code == 200
        refresh_token = login_response.data["refresh"]

        refresh_response = anon_client.post(
            REFRESH_URL, {"refresh": refresh_token}, format="json"
        )

        assert refresh_response.status_code == 200
        access_token = refresh_response.data["access"]
        assert access_token

        anon_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        me_response = anon_client.get(ME_URL)

        assert me_response.status_code == 200
        assert me_response.data["id"] == user.id

    def test_invalid_refresh_returns_401(self, anon_client):
        response = anon_client.post(
            REFRESH_URL, {"refresh": "not-a-real-token"}, format="json"
        )

        assert response.status_code == 401

    def test_missing_refresh_returns_400(self, anon_client):
        response = anon_client.post(REFRESH_URL, {}, format="json")

        assert response.status_code == 400

    def test_access_token_as_refresh_is_rejected(self, anon_client, user):
        login_response = login(anon_client)
        assert login_response.status_code == 200
        access_token = login_response.data["access"]

        response = anon_client.post(
            REFRESH_URL, {"refresh": access_token}, format="json"
        )

        assert response.status_code == 401
