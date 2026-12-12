from rest_framework import serializers

from .models import Event


class EventSerializer(serializers.ModelSerializer):
    """Serialize and validate event data."""

    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0)
    seats_available = serializers.IntegerField(min_value=0)

    class Meta:
        model = Event
        fields = (
            "id",
            "code",
            "name",
            "venue",
            "category",
            "starts_at",
            "price",
            "seats_available",
        )
        extra_kwargs = {"code": {"validators": []}}

    def validate_code(self, value):
        """Ensure the code is unique across other events."""
        queryset = Event.objects.filter(code=value)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(
                "An event with this code already exists."
            )
        return value
