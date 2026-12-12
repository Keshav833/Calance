from rest_framework import generics, permissions

from .models import Event
from .serializers import EventSerializer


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
