from django.urls import path

from bookings.views import BookView, MyBookingsView

urlpatterns = [
    path("bookings/me", MyBookingsView.as_view(), name="my-bookings"),
    path("events/<int:pk>/book", BookView.as_view(), name="book-tickets"),
]
