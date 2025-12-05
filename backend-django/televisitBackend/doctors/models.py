from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
from users.models import User
import uuid


class Category(models.Model):
    """Medical specialties and categories"""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True, max_length=100, db_index=True)
    name = models.CharField(max_length=100)
    name_fa = models.CharField(max_length=100, blank=True, help_text="Persian name")
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=50, blank=True, help_text="Icon name or emoji")
    is_active = models.BooleanField(default=True)
    order = models.IntegerField(default=0, help_text="Display order")

    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'categories'
        verbose_name = 'Category'
        verbose_name_plural = 'Categories'
        ordering = ['order', 'name']

    def __str__(self):
        return self.name


class DoctorProfile(models.Model):
    """Extended profile for doctors"""

    EXPERIENCE_CHOICES = [
        ('0-2', '0-2 years'),
        ('3-5', '3-5 years'),
        ('6-10', '6-10 years'),
        ('10+', '10+ years'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='doctor_profile',
        limit_choices_to={'role': 'doctor'}
    )

    # Categories (specialties)
    categories = models.ManyToManyField(Category, related_name='doctors', blank=True)

    # Professional Information
    medical_license_number = models.CharField(max_length=100, blank=True)
    license_verified = models.BooleanField(default=False)
    license_document = models.URLField(max_length=500, blank=True, null=True)

    qualifications = models.TextField(
        blank=True,
        help_text="Education, degrees, certifications"
    )
    experience_years = models.CharField(
        max_length=10,
        choices=EXPERIENCE_CHOICES,
        blank=True
    )
    bio = models.TextField(max_length=2000, blank=True)

    # Languages
    languages = models.JSONField(
        default=list,
        blank=True,
        help_text="List of language codes, e.g., ['en', 'fa', 'ar']"
    )

    # Availability
    is_available_online = models.BooleanField(default=True)
    is_available_in_person = models.BooleanField(default=False)

    # Pricing (in cents/fils to avoid decimal issues)
    price_per_visit_online = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text="Price in cents for online consultation"
    )
    price_per_visit_in_person = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text="Price in cents for in-person consultation"
    )
    currency = models.CharField(max_length=3, default='USD')

    # Location (for in-person visits)
    clinic_name = models.CharField(max_length=200, blank=True)
    clinic_address = models.TextField(blank=True)
    clinic_city = models.CharField(max_length=100, blank=True)
    clinic_state = models.CharField(max_length=100, blank=True)
    clinic_country = models.CharField(max_length=100, blank=True)
    clinic_postal_code = models.CharField(max_length=20, blank=True)

    # Geolocation for clinic
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True
    )

    # Ratings & Stats
    rating_average = models.DecimalField(
        max_digits=3,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0), MaxValueValidator(5)]
    )
    rating_count = models.IntegerField(default=0)
    total_appointments = models.IntegerField(default=0)

    # Status
    is_accepting_patients = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)

    # Metadata
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'doctor_profiles'
        verbose_name = 'Doctor Profile'
        verbose_name_plural = 'Doctor Profiles'
        indexes = [
            models.Index(fields=['rating_average', '-created_at']),
            models.Index(fields=['is_accepting_patients', 'license_verified']),
        ]

    def __str__(self):
        return f"Dr. {self.user.profile.get_full_name() or self.user.email}"

    @property
    def price_online_display(self):
        """Convert cents to dollars for display"""
        return self.price_per_visit_online / 100

    @property
    def price_in_person_display(self):
        """Convert cents to dollars for display"""
        return self.price_per_visit_in_person / 100

    def update_rating(self):
        """Recalculate average rating from reviews"""
        from apps.reviews.models import Review  # Avoid circular import
        reviews = Review.objects.filter(doctor=self.user, is_published=True)

        if reviews.exists():
            self.rating_count = reviews.count()
            self.rating_average = reviews.aggregate(
                avg=models.Avg('rating')
            )['avg'] or 0
        else:
            self.rating_count = 0
            self.rating_average = 0

        self.save(update_fields=['rating_average', 'rating_count'])


class ScheduleSlot(models.Model):
    """Available time slots for doctors"""

    STATUS_CHOICES = [
        ('available', 'Available'),
        ('booked', 'Booked'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    doctor = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='schedule_slots',
        limit_choices_to={'role': 'doctor'}
    )

    # Time
    start_datetime = models.DateTimeField(db_index=True)
    end_datetime = models.DateTimeField()

    # Type
    is_online = models.BooleanField(default=True)
    is_in_person = models.BooleanField(default=False)

    # Status
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='available',
        db_index=True
    )

    # Price at time of slot creation (can differ from current profile price)
    price = models.IntegerField(
        validators=[MinValueValidator(0)],
        help_text="Price in cents at time of creation"
    )

    # Notes
    notes = models.TextField(blank=True, help_text="Internal notes for this slot")

    # Metadata
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'schedule_slots'
        verbose_name = 'Schedule Slot'
        verbose_name_plural = 'Schedule Slots'
        ordering = ['start_datetime']
        indexes = [
            models.Index(fields=['doctor', 'start_datetime', 'status']),
            models.Index(fields=['status', 'start_datetime']),
        ]
        constraints = [
            models.CheckConstraint(
                check=models.Q(end_datetime__gt=models.F('start_datetime')),
                name='end_after_start'
            )
        ]

    def __str__(self):
        return f"{self.doctor.profile.get_full_name()} - {self.start_datetime}"

    def clean(self):
        """Validate slot"""
        from django.core.exceptions import ValidationError

        # Validate consultation type
        if not self.is_online and not self.is_in_person:
            raise ValidationError('Slot must be available for online or in-person consultation')

        if self.start_datetime and self.end_datetime:
            if self.end_datetime <= self.start_datetime:
                raise ValidationError('End time must be after start time')

            # Check for overlapping slots with database-level locking
            from django.db import transaction

            # Note: For bulk operations, we skip this check as it's handled differently
            if not getattr(self, '_skip_overlap_check', False):
                with transaction.atomic():
                    overlapping = ScheduleSlot.objects.select_for_update().filter(
                        doctor=self.doctor,
                        status='available',
                        start_datetime__lt=self.end_datetime,
                        end_datetime__gt=self.start_datetime
                    ).exclude(pk=self.pk)

                    if overlapping.exists():
                        raise ValidationError('This slot overlaps with an existing slot')

    def save(self, *args, **kwargs):
        # Allow skipping validation for bulk creates (set _skip_validation=True)
        if not getattr(self, '_skip_validation', False):
            self.full_clean()
        super().save(*args, **kwargs)

    @property
    def is_past(self):
        """Check if slot is in the past"""
        return self.start_datetime < timezone.now()

    @property
    def duration_minutes(self):
        """Get slot duration in minutes"""
        delta = self.end_datetime - self.start_datetime
        return int(delta.total_seconds() / 60)