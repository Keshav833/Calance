from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .exceptions import EventsError, EventNotFoundError, InvalidSeatsError
from .filters import filter_events
from .models import Event
from .serializers import EventSearchParamsSerializer, EventSerializer
from .services import add_seats


class EventListCreateView(generics.ListCreateAPIView):
    """List upcoming events and let admins create new ones."""

    serializer_class = EventSerializer

    def get_permissions(self):
        """Require admin for writes and login for reads."""
        if self.request.method == "POST":
            return [permissions.IsAdminUser()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        """Return upcoming events ordered by start time."""
        return Event.objects.upcoming().order_by("starts_at")


class EventSearchView(generics.ListAPIView):
    """Search upcoming events with optional filters."""

    serializer_class = EventSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Return upcoming events ordered by start time."""
        return Event.objects.upcoming().order_by("starts_at")

    def list(self, request, *args, **kwargs):
        """Validate query params, filter the queryset, and return a list."""
        params_serializer = EventSearchParamsSerializer(data=request.query_params)
        params_serializer.is_valid(raise_exception=True)

        queryset = filter_events(
            self.get_queryset(), params_serializer.validated_data
        )
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Update or delete a single event."""

    serializer_class = EventSerializer
    queryset = Event.objects.all()
    permission_classes = [permissions.IsAdminUser]
    http_method_names = ["put", "delete", "options", "head"]


_EVENTS_ERROR_STATUS = {
    EventNotFoundError: status.HTTP_404_NOT_FOUND,
    InvalidSeatsError: status.HTTP_400_BAD_REQUEST,
}


def _events_error_response(exc):
    """Build the HTTP response for an events domain error."""
    for exc_type, http_status in _EVENTS_ERROR_STATUS.items():
        if isinstance(exc, exc_type):
            if isinstance(exc, InvalidSeatsError):
                return Response({"seats": [str(exc)]}, status=http_status)
            return Response({"detail": str(exc)}, status=http_status)
    raise exc


class AddSeatsView(APIView):
    """Add seats to an existing event (admin only)."""

    permission_classes = [permissions.IsAdminUser]

    def post(self, request, pk):
        data = request.data if isinstance(request.data, dict) else {}
        seats = data.get("seats")
        try:
            event = add_seats(pk, seats)
        except EventsError as exc:
            return _events_error_response(exc)
        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)
