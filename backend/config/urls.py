from django.contrib import admin
from django.urls import include, path

from events.views import EventListCreateView

urlpatterns = [
    path('admin/', admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/events", EventListCreateView.as_view(), name="event-list"),
]
