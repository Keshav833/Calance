from django.urls import path

from .views import AddSeatsView

urlpatterns = [
    path("events/<int:pk>/add-seats", AddSeatsView.as_view(), name="event-add-seats"),
]
