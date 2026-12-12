from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings import services
from bookings.exceptions import (
    BookingAlreadyCancelledError,
    BookingError,
    BookingNotFoundError,
    EventAlreadyStartedError,
    EventNotBookableError,
    EventNotFoundError,
    InsufficientSeatsError,
    InvalidTicketsError,
)
from bookings.models import Booking
from bookings.serializers import BookingListSerializer, BookingSerializer

_BOOKING_ERROR_STATUS = {
    EventNotFoundError: status.HTTP_404_NOT_FOUND,
    BookingNotFoundError: status.HTTP_404_NOT_FOUND,
    InvalidTicketsError: status.HTTP_400_BAD_REQUEST,
    InsufficientSeatsError: status.HTTP_400_BAD_REQUEST,
    EventNotBookableError: status.HTTP_400_BAD_REQUEST,
    BookingAlreadyCancelledError: status.HTTP_400_BAD_REQUEST,
    EventAlreadyStartedError: status.HTTP_400_BAD_REQUEST,
}


def _booking_error_response(exc):
    """Build the HTTP response for a booking domain error."""
    for exc_type, http_status in _BOOKING_ERROR_STATUS.items():
        if isinstance(exc, exc_type):
            if isinstance(exc, InvalidTicketsError):
                return Response({"tickets": [str(exc)]}, status=http_status)
            return Response({"detail": str(exc)}, status=http_status)
    raise exc


class BookView(APIView):
    """Create a booking for an event."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        data = request.data if isinstance(request.data, dict) else {}
        tickets = data.get("tickets")
        try:
            booking = services.book_tickets(request.user, pk, tickets)
        except BookingError as exc:
            return _booking_error_response(exc)
        return Response(
            BookingSerializer(booking).data,
            status=status.HTTP_201_CREATED,
        )


class MyBookingsView(generics.ListAPIView):
    """List the authenticated user's bookings, newest first."""

    serializer_class = BookingListSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        """Return only the request user's bookings with events joined."""
        return (
            Booking.objects.filter(user=self.request.user)
            .select_related("event")
            .order_by("-booked_at", "-id")
        )


class CancelBookingView(APIView):
    """Cancel the authenticated user's booking."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            booking = services.cancel_booking(request.user, pk)
        except BookingError as exc:
            return _booking_error_response(exc)
        return Response(
            BookingListSerializer(booking).data,
            status=status.HTTP_200_OK,
        )
