from rest_framework import serializers
from django.utils import timezone
from datetime import timedelta
from .models import Category, DoctorProfile, ScheduleSlot
from users.serializers import ProfileSerializer


class CategorySerializer(serializers.ModelSerializer):
    """Serializer for categories"""

    doctor_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id', 'slug', 'name', 'name_fa', 'description',
            'icon', 'is_active', 'order', 'doctor_count'
        ]
        read_only_fields = ['id']

    def get_doctor_count(self, obj):
        return obj.doctors.filter(
            license_verified=True,
            is_accepting_patients=True
        ).count()


class DoctorProfileSerializer(serializers.ModelSerializer):
    """Serializer for doctor profile"""

    # User related fields
    user_id = serializers.SerializerMethodField()
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.profile.first_name', read_only=True)
    last_name = serializers.CharField(source='user.profile.last_name', read_only=True)
    full_name = serializers.SerializerMethodField()
    avatar = serializers.URLField(source='user.profile.avatar', read_only=True)

    # Categories
    categories = CategorySerializer(many=True, read_only=True)
    category_ids = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Category.objects.filter(is_active=True),
        write_only=True,
        source='categories'
    )

    # Pricing display
    price_online = serializers.DecimalField(
        source='price_online_display',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    price_in_person = serializers.DecimalField(
        source='price_in_person_display',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    # Next available slot
    next_available_slot = serializers.SerializerMethodField()

    class Meta:
        model = DoctorProfile
        fields = [
            'id', 'user_id', 'email', 'first_name', 'last_name', 'full_name', 'avatar',
            'categories', 'category_ids',
            'medical_license_number', 'license_verified',
            'qualifications', 'experience_years', 'bio', 'languages',
            'is_available_online', 'is_available_in_person',
            'price_online', 'price_in_person', 'currency',
            'price_per_visit_online', 'price_per_visit_in_person',
            'clinic_name', 'clinic_address', 'clinic_city', 'clinic_state',
            'clinic_country', 'clinic_postal_code', 'latitude', 'longitude',
            'rating_average', 'rating_count', 'total_appointments',
            'is_accepting_patients', 'is_featured',
            'next_available_slot', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'license_verified', 'rating_average', 'rating_count',
            'total_appointments', 'created_at', 'updated_at'
        ]

    def get_full_name(self, obj):
        return obj.user.profile.get_full_name()

    def get_user_id(self, obj):
        return str(obj.user.id)

    def get_next_available_slot(self, obj):
        """Get the next available appointment slot"""
        next_slot = ScheduleSlot.objects.filter(
            doctor=obj.user,
            status='available',
            start_datetime__gt=timezone.now()
        ).order_by('start_datetime').first()

        if next_slot:
            return {
                'id': str(next_slot.id),
                'start': next_slot.start_datetime,
                'end': next_slot.end_datetime,
                'is_online': next_slot.is_online,
            }
        return None


class DoctorListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for doctor listing"""

    user_id = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    avatar = serializers.URLField(source='user.profile.avatar', read_only=True)
    categories = CategorySerializer(many=True, read_only=True)
    price_online = serializers.DecimalField(
        source='price_online_display',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    price_in_person = serializers.DecimalField(
        source='price_in_person_display',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    class Meta:
        model = DoctorProfile
        fields = [
            'id', 'user_id', 'full_name', 'avatar', 'categories',
            'experience_years', 'bio',
            'is_available_online', 'is_available_in_person',
            'price_online', 'price_in_person', 'currency',
            'clinic_city', 'clinic_country',
            'rating_average', 'rating_count',
            'is_accepting_patients', 'is_featured'
        ]

    def get_full_name(self, obj):
        return f"Dr. {obj.user.profile.get_full_name()}"

    def get_user_id(self, obj):
        return str(obj.user.id)


class ScheduleSlotSerializer(serializers.ModelSerializer):
    """Serializer for schedule slots"""

    doctor = serializers.PrimaryKeyRelatedField(read_only=True, required=False)
    doctor_name = serializers.SerializerMethodField()
    duration_minutes = serializers.ReadOnlyField()
    price_display = serializers.SerializerMethodField()
    # Make price optional - will use doctor profile default if not provided
    price = serializers.IntegerField(required=False, allow_null=True, min_value=0)

    class Meta:
        model = ScheduleSlot
        fields = [
            'id', 'doctor', 'doctor_name',
            'start_datetime', 'end_datetime', 'duration_minutes',
            'is_online', 'is_in_person',
            'status', 'price', 'price_display',
            'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'doctor', 'status', 'price_display', 'created_at', 'updated_at']

    def get_doctor_name(self, obj):
        return obj.doctor.profile.get_full_name()

    def get_price_display(self, obj):
        return obj.price / 100

    def validate(self, data):
        """Validate slot creation"""
        # Validate consultation type
        if not data.get('is_online') and not data.get('is_in_person'):
            raise serializers.ValidationError(
                "At least one consultation type (online or in-person) must be selected"
            )

        start = data.get('start_datetime')
        end = data.get('end_datetime')

        # Check if start is in the future
        if start and start < timezone.now():
            raise serializers.ValidationError(
                "Cannot create slots in the past"
            )

        # Check duration (minimum 15 minutes, maximum 4 hours)
        if start and end:
            duration = (end - start).total_seconds() / 60
            if duration < 15:
                raise serializers.ValidationError(
                    "Slot duration must be at least 15 minutes"
                )
            if duration > 240:
                raise serializers.ValidationError(
                    "Slot duration cannot exceed 4 hours"
                )

        return data

    def create(self, validated_data):
        """Auto-set price from doctor's profile if not provided"""
        # Get doctor from context (passed in view)
        doctor = self.context.get('doctor')
        if not doctor and 'request' in self.context:
            doctor = self.context['request'].user

        if not doctor:
            raise serializers.ValidationError("Doctor is required")

        # Check if doctor has a profile
        try:
            doctor_profile = doctor.doctor_profile
        except DoctorProfile.DoesNotExist:
            raise serializers.ValidationError(
                "Please complete your doctor profile before creating slots"
            )

        # Use provided price OR fall back to doctor's profile default price
        if 'price' not in validated_data or validated_data.get('price') is None:
            is_online = validated_data.get('is_online', True)

            # Get default price from doctor's profile
            if is_online:
                validated_data['price'] = doctor_profile.price_per_visit_online
            else:
                validated_data['price'] = doctor_profile.price_per_visit_in_person

        # Set doctor in validated_data for model creation
        validated_data['doctor'] = doctor

        return super().create(validated_data)


class BulkScheduleSlotSerializer(serializers.Serializer):
    """Serializer for creating multiple slots at once"""

    date = serializers.DateField()
    start_time = serializers.TimeField()
    end_time = serializers.TimeField()
    slot_duration = serializers.IntegerField(min_value=15, max_value=240)
    is_online = serializers.BooleanField(default=True)
    is_in_person = serializers.BooleanField(default=False)
    price = serializers.IntegerField(required=False, allow_null=True, min_value=0,
                                     help_text="Price in cents. If not provided, uses doctor's profile default")
    repeat_days = serializers.IntegerField(
        min_value=0,
        max_value=90,
        default=0,
        help_text="Number of days to repeat this schedule"
    )

    def validate(self, data):
        """Validate bulk slot creation"""
        # Validate consultation type
        if not data.get('is_online') and not data.get('is_in_person'):
            raise serializers.ValidationError(
                "At least one consultation type (online or in-person) must be selected"
            )

        if data['end_time'] <= data['start_time']:
            raise serializers.ValidationError(
                "End time must be after start time"
            )

        # Calculate total duration with proper timezone handling
        dt_start = timezone.datetime.combine(data['date'], data['start_time'])
        dt_end = timezone.datetime.combine(data['date'], data['end_time'])

        # Make timezone-aware only if naive
        if timezone.is_naive(dt_start):
            start_datetime = timezone.make_aware(dt_start)
        else:
            start_datetime = dt_start

        if timezone.is_naive(dt_end):
            end_datetime = timezone.make_aware(dt_end)
        else:
            end_datetime = dt_end

        total_minutes = (end_datetime - start_datetime).total_seconds() / 60

        if total_minutes < data['slot_duration']:
            raise serializers.ValidationError(
                "Time range is shorter than slot duration"
            )

        return data

    def create_slots(self, doctor):
        """Create multiple slots based on the schedule"""
        # Check if doctor has a profile
        try:
            doctor_profile = doctor.doctor_profile
        except DoctorProfile.DoesNotExist:
            raise serializers.ValidationError(
                "Please complete your doctor profile before creating slots"
            )

        slots_created = []
        date = self.validated_data['date']
        start_time = self.validated_data['start_time']
        end_time = self.validated_data['end_time']
        slot_duration = self.validated_data['slot_duration']
        repeat_days = self.validated_data.get('repeat_days', 0)

        # Determine price: use provided price OR doctor's profile default
        custom_price = self.validated_data.get('price')
        if custom_price is not None:
            price = custom_price
        else:
            # Use doctor's profile default price
            if self.validated_data['is_online']:
                price = doctor_profile.price_per_visit_online
            else:
                price = doctor_profile.price_per_visit_in_person

        # Generate slots for each day
        for day_offset in range(repeat_days + 1):
            current_date = date + timedelta(days=day_offset)

            # Skip if date is in the past
            if current_date < timezone.now().date():
                continue

            # Create slots for this day
            current_time = start_time
            first_slot_of_day = True

            while True:
                # Create datetime and make timezone-aware if needed
                dt = timezone.datetime.combine(current_date, current_time)
                if timezone.is_naive(dt):
                    slot_start = timezone.make_aware(dt)
                else:
                    slot_start = dt

                slot_end = slot_start + timedelta(minutes=slot_duration)

                # Check if we've exceeded the end time
                if slot_end.time() > end_time:
                    break

                # Skip if slot is in the past
                if slot_start < timezone.now():
                    # If first slot of the day is in the past, skip entire day
                    if first_slot_of_day:
                        break

                    current_time = (
                            timezone.datetime.combine(current_date, current_time) +
                            timedelta(minutes=slot_duration)
                    ).time()
                    continue

                first_slot_of_day = False

                # Create the slot
                slot = ScheduleSlot.objects.create(
                    doctor=doctor,
                    start_datetime=slot_start,
                    end_datetime=slot_end,
                    is_online=self.validated_data['is_online'],
                    is_in_person=self.validated_data['is_in_person'],
                    price=price,
                    status='available'
                )
                slots_created.append(slot)

                # Move to next slot
                current_time = (
                        timezone.datetime.combine(current_date, current_time) +
                        timedelta(minutes=slot_duration)
                ).time()

        return slots_created