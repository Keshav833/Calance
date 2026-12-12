"""Queryset filtering helpers for events."""


def filter_events(queryset, params):
    """Apply validated search params to an event queryset."""
    filters = {}

    if params.get("name"):
        filters["name__icontains"] = params["name"]
    if params.get("venue"):
        filters["venue__icontains"] = params["venue"]
    if params.get("category"):
        filters["category"] = params["category"]
    if params.get("date_from"):
        filters["starts_at__date__gte"] = params["date_from"]
    if params.get("date_to"):
        filters["starts_at__date__lte"] = params["date_to"]
    if params.get("min_price") is not None:
        filters["price__gte"] = params["min_price"]
    if params.get("max_price") is not None:
        filters["price__lte"] = params["max_price"]

    if filters:
        return queryset.filter(**filters)
    return queryset
