from rest_framework import serializers

from .models import Category, Event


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


class EventSearchParamsSerializer(serializers.Serializer):
    """Validate optional search query params for events."""

    name = serializers.CharField(required=False, allow_blank=True)
    venue = serializers.CharField(required=False, allow_blank=True)
    category = serializers.ChoiceField(choices=Category.choices, required=False)
    date_from = serializers.DateField(required=False)
    date_to = serializers.DateField(required=False)
    min_price = serializers.DecimalField(
        required=False, max_digits=10, decimal_places=2
    )
    max_price = serializers.DecimalField(
        required=False, max_digits=10, decimal_places=2
    )

    def validate(self, attrs):
        """Ensure date and price ranges are ordered."""
        date_from = attrs.get("date_from")
        date_to = attrs.get("date_to")
        if date_from and date_to and date_from > date_to:
            raise serializers.ValidationError(
                {"date_from": "date_from must be less than or equal to date_to."}
            )

        min_price = attrs.get("min_price")
        max_price = attrs.get("max_price")
        if min_price is not None and max_price is not None and min_price > max_price:
            raise serializers.ValidationError(
                {"max_price": "max_price must be greater than or equal to min_price."}
            )
        return attrs
