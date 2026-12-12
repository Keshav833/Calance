from django.urls import path

from bookings.views import BookView, CancelBookingView, MyBookingsView

urlpatterns = [
    path("bookings/me", MyBookingsView.as_view(), name="my-bookings"),
    path("bookings/<int:pk>/cancel", CancelBookingView.as_view(), name="cancel-booking"),
    path("events/<int:pk>/book", BookView.as_view(), name="book-tickets"),
]
