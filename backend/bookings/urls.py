from django.urls import path

from bookings.views import BookView

urlpatterns = [
    path("events/<int:pk>/book", BookView.as_view(), name="book-tickets"),
]
