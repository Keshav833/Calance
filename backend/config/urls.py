from django.contrib import admin
from django.urls import include, path

from events.views import EventDetailView, EventListCreateView, EventSearchView

urlpatterns = [
    path('admin/', admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/events", EventListCreateView.as_view(), name="event-list"),
    path("api/events/search", EventSearchView.as_view(), name="event-search"),
    path("api/events/<int:pk>", EventDetailView.as_view(), name="event-detail"),
    path("api/", include("events.urls")),
    path("api/", include("bookings.urls")),
]
