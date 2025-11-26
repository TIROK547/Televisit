import django_filters
from django.db.models import Q
from .models import DoctorProfile, Category
import uuid


class DoctorProfileFilter(django_filters.FilterSet):
    """Advanced filtering for doctor profiles"""

    # Category filter (accepts UUID or slug)
    category = django_filters.CharFilter(method='filter_category')

    # Price filters (in dollars, will be converted to cents)
    min_price = django_filters.NumberFilter(method='filter_min_price')
    max_price = django_filters.NumberFilter(method='filter_max_price')

    # Rating filter
    min_rating = django_filters.NumberFilter(
        field_name='rating_average',
        lookup_expr='gte'
    )

    # Availability filters
    online = django_filters.BooleanFilter(field_name='is_available_online')
    in_person = django_filters.BooleanFilter(field_name='is_available_in_person')
    accepting = django_filters.BooleanFilter(field_name='is_accepting_patients')
    featured = django_filters.BooleanFilter(field_name='is_featured')

    # Location filters
    city = django_filters.CharFilter(
        field_name='clinic_city',
        lookup_expr='icontains'
    )
    country = django_filters.CharFilter(
        field_name='clinic_country',
        lookup_expr='icontains'
    )

    # Experience filter
    experience = django_filters.ChoiceFilter(
        field_name='experience_years',
        choices=DoctorProfile.EXPERIENCE_CHOICES
    )

    # Language filter (accepts language code)
    language = django_filters.CharFilter(method='filter_language')

    class Meta:
        model = DoctorProfile
        fields = [
            'category', 'min_price', 'max_price', 'min_rating',
            'online', 'in_person', 'accepting', 'featured',
            'city', 'country', 'experience', 'language'
        ]

    def filter_category(self, queryset, name, value):
        """Filter by category UUID or slug"""
        # Try to parse as UUID first
        try:
            uuid.UUID(value)
            # If it's a valid UUID, filter by ID or slug
            return queryset.filter(
                Q(categories__id=value) | Q(categories__slug=value)
            ).distinct()
        except (ValueError, AttributeError):
            # If it's not a valid UUID, only filter by slug
            return queryset.filter(categories__slug=value).distinct()

    def filter_min_price(self, queryset, name, value):
        """Filter by minimum price (convert dollars to cents)"""
        cents = int(float(value) * 100)
        return queryset.filter(price_per_visit_online__gte=cents)

    def filter_max_price(self, queryset, name, value):
        """Filter by maximum price (convert dollars to cents)"""
        cents = int(float(value) * 100)
        return queryset.filter(price_per_visit_online__lte=cents)

    def filter_language(self, queryset, name, value):
        """Filter by language code in languages JSON field"""
        return queryset.filter(languages__contains=[value])