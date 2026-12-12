import pytest

from events.models import Event

pytestmark = pytest.mark.django_db

EVENTS_URL = "/api/events"

VALID_EVENT = {
    "code": "EVT-001",
    "name": "Test Concert",
    "venue": "Test Arena",
    "category": "concert",
    "starts_at": "2026-12-12T18:00:00+00:00",
    "price": "19.99",
    "seats_available": 100,
}


class TestCreateEvent:
    def test_admin_can_create_event(self, admin_client):
        response = admin_client.post(EVENTS_URL, VALID_EVENT, format="json")

        assert response.status_code == 201
        assert "id" in response.data
        assert response.data["code"] == VALID_EVENT["code"]
        assert Event.objects.filter(code=VALID_EVENT["code"]).exists()

    def test_zero_price_and_seats_are_allowed(self, admin_client):
        payload = {
            **VALID_EVENT,
            "code": "EVT-FREE",
            "price": "0",
            "seats_available": 0,
        }

        response = admin_client.post(EVENTS_URL, payload, format="json")

        assert response.status_code == 201

    def test_unauthenticated_user_gets_401(self, anon_client):
        response = anon_client.post(EVENTS_URL, VALID_EVENT, format="json")

        assert response.status_code == 401

    def test_non_admin_user_gets_403(self, user_client):
        response = user_client.post(EVENTS_URL, VALID_EVENT, format="json")

        assert response.status_code == 403

    def test_duplicate_code_returns_400_with_clear_message(self, admin_client):
        admin_client.post(EVENTS_URL, VALID_EVENT, format="json")
        payload = {**VALID_EVENT, "name": "Duplicate Event"}

        response = admin_client.post(EVENTS_URL, payload, format="json")

        assert response.status_code == 400
        assert "code" in response.data

    def test_negative_price_returns_400(self, admin_client):
        payload = {**VALID_EVENT, "code": "EVT-NEG-PRICE", "price": "-1"}

        response = admin_client.post(EVENTS_URL, payload, format="json")

        assert response.status_code == 400
        assert "price" in response.data

    def test_negative_seats_returns_400(self, admin_client):
        payload = {**VALID_EVENT, "code": "EVT-NEG-SEATS", "seats_available": -1}

        response = admin_client.post(EVENTS_URL, payload, format="json")

        assert response.status_code == 400
        assert "seats_available" in response.data

    def test_invalid_category_returns_400(self, admin_client):
        payload = {**VALID_EVENT, "code": "EVT-BAD-CAT", "category": "invalid"}

        response = admin_client.post(EVENTS_URL, payload, format="json")

        assert response.status_code == 400
        assert "category" in response.data
