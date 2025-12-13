from rest_framework import serializers
from django.utils import timezone
from django.conf import settings
from datetime import timedelta
import pytz
from .models import Appointment, EmergencyBooking, AppointmentNote
from doctors.models import ScheduleSlot
from doctors.serializers import ScheduleSlotSerializer


class AppointmentSerializer(serializers.ModelSerializer):
    """Full appointment serializer"""

    # Related data
    patient_name = serializers.SerializerMethodField()
    patient_email = serializers.EmailField(source='patient.email', read_only=True)
    doctor_name = serializers.SerializerMethodField()
    doctor_email = serializers.EmailField(source='doctor.email', read_only=True)

    # Display fields
    price_display = serializers.ReadOnlyField()
    duration_minutes = serializers.ReadOnlyField()

    # Status checks
    is_upcoming = serializers.ReadOnlyField()
    is_past = serializers.ReadOnlyField()
    can_cancel = serializers.ReadOnlyField()
    can_reschedule = serializers.ReadOnlyField()

    # Timezone conversion
    local_start_datetime = serializers.SerializerMethodField()
    local_end_datetime = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = [
            'id', 'patient', 'patient_name', 'patient_email',
            'doctor', 'doctor_name', 'doctor_email',
            'slot', 'start_datetime', 'end_datetime',
            'local_start_datetime', 'local_end_datetime',
            'patient_timezone', 'appointment_type', 'urgency',
            'is_emergency_booking', 'status', 'booking_method',
            'chief_complaint', 'symptoms', 'patient_notes',
            'triage_request_id', 'ai_recommended_category', 'ai_urgency_score',
            'price_paid', 'price_display', 'currency',
            'payment_id', 'payment_status',
            'video_room_url', 'video_room_id',
            'duration_minutes', 'is_upcoming', 'is_past',
            'can_cancel', 'can_reschedule',
            'cancellation_reason', 'cancelled_at',
            'diagnosis', 'prescription', 'doctor_notes',
            'follow_up_required', 'follow_up_date',
            'created_at', 'updated_at', 'completed_at'
        ]
        read_only_fields = [
            'id', 'payment_status', 'video_room_url', 'video_room_id',
            'cancelled_at', 'created_at', 'updated_at', 'completed_at'
        ]

    def get_patient_name(self, obj):
        return obj.patient.profile.get_full_name()

    def get_doctor_name(self, obj):
        return f"Dr. {obj.doctor.profile.get_full_name()}"

    def get_local_start_datetime(self, obj):
        """Convert UTC to patient's local timezone"""
        if not obj.patient_timezone:
            return obj.start_datetime
        try:
            tz = pytz.timezone(obj.patient_timezone)
            return obj.start_datetime.astimezone(tz)
        except:
            return obj.start_datetime

    def get_local_end_datetime(self, obj):
        """Convert UTC to patient's local timezone"""
        if not obj.patient_timezone:
            return obj.end_datetime
        try:
            tz = pytz.timezone(obj.patient_timezone)
            return obj.end_datetime.astimezone(tz)
        except:
            return obj.end_datetime


class CreateAppointmentSerializer(serializers.Serializer):
    """Serializer for creating appointments"""

    doctor_id = serializers.UUIDField(required=True)
    slot_id = serializers.UUIDField(required=False, allow_null=True)

    # Manual date/time selection (if no slot_id)
    start_datetime = serializers.DateTimeField(required=False, allow_null=True)
    end_datetime = serializers.DateTimeField(required=False, allow_null=True)

    appointment_type = serializers.ChoiceField(
        choices=['online', 'in_person'],
        default='online'
    )
    patient_timezone = serializers.CharField(
        required=False,
        default='UTC'
    )

    # Chief complaint
    chief_complaint = serializers.CharField(
        required=False,
        allow_blank=True
    )
    symptoms = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        default=list
    )
    patient_notes = serializers.CharField(
        required=False,
        allow_blank=True
    )

    # AI triage (optional)
    triage_request_id = serializers.UUIDField(required=False, allow_null=True)
    ai_recommended_category = serializers.CharField(required=False, allow_blank=True)
    booking_method = serializers.ChoiceField(
        choices=['manual', 'ai_recommended'],
        default='manual'
    )

    def validate(self, data):
        """Validate appointment creation"""
        # Must provide either slot_id or start/end datetime
        if not data.get('slot_id') and not (data.get('start_datetime') and data.get('end_datetime')):
            raise serializers.ValidationError(
                "Either slot_id or start_datetime/end_datetime must be provided"
            )

        # If slot_id provided, verify it's available
        if data.get('slot_id'):
            try:
                slot = ScheduleSlot.objects.get(id=data['slot_id'])
                if slot.status != 'available':
                    raise serializers.ValidationError(
                        "This time slot is no longer available"
                    )
                if slot.start_datetime < timezone.now():
                    raise serializers.ValidationError(
                        "Cannot book slots in the past"
                    )
            except ScheduleSlot.DoesNotExist:
                raise serializers.ValidationError("Invalid slot_id")

        return data

    def create(self, validated_data):
        """Create appointment from validated data"""
        user = self.context['request'].user

        # Get or create slot
        if validated_data.get('slot_id'):
            slot = ScheduleSlot.objects.get(id=validated_data['slot_id'])
            doctor_id = slot.doctor.id
            start_datetime = slot.start_datetime
            end_datetime = slot.end_datetime
            price = slot.price
        else:
            doctor_id = validated_data['doctor_id']
            start_datetime = validated_data['start_datetime']
            end_datetime = validated_data['end_datetime']
            slot = None
            # Get price from doctor profile
            from doctors.models import DoctorProfile
            doctor_profile = DoctorProfile.objects.get(user_id=doctor_id)
            if validated_data['appointment_type'] == 'online':
                price = doctor_profile.price_per_visit_online
            else:
                price = doctor_profile.price_per_visit_in_person

        # Create appointment
        appointment = Appointment.objects.create(
            patient=user,
            doctor_id=doctor_id,
            slot=slot,
            start_datetime=start_datetime,
            end_datetime=end_datetime,
            patient_timezone=validated_data.get('patient_timezone', 'UTC'),
            appointment_type=validated_data['appointment_type'],
            booking_method=validated_data.get('booking_method', 'manual'),
            chief_complaint=validated_data.get('chief_complaint', ''),
            symptoms=validated_data.get('symptoms', []),
            patient_notes=validated_data.get('patient_notes', ''),
            triage_request_id=validated_data.get('triage_request_id'),
            ai_recommended_category=validated_data.get('ai_recommended_category', ''),
            price_paid=price,
            status='pending'
        )

        # Mark slot as booked if exists
        if slot:
            slot.status = 'booked'
            slot.save()

        return appointment


class EmergencyBookingSerializer(serializers.Serializer):
    """Serializer for emergency booking flow"""

    symptoms_text = serializers.CharField(required=True)
    patient_timezone = serializers.CharField(default='UTC')

    def validate_symptoms_text(self, value):
        """Validate symptoms text"""
        if len(value) < 10:
            raise serializers.ValidationError(
                "Please provide more details about your symptoms"
            )
        return value

    def create(self, validated_data):
        """Process emergency booking"""
        user = self.context['request'].user
        symptoms_text = validated_data['symptoms_text']
        patient_timezone = validated_data.get('patient_timezone', 'UTC')

        # Call AI emergency detection (to be implemented)
        ai_result = self.check_emergency_with_ai(symptoms_text)

        # Create emergency booking record
        emergency_booking = EmergencyBooking.objects.create(
            patient=user,
            symptoms_text=symptoms_text,
            ai_assessment=ai_result,
            is_emergency=ai_result.get('is_emergency', False),
            urgency_score=ai_result.get('urgency_score', 3),
            lock_expires_at=timezone.now() + timedelta(minutes=15)
        )

        # If emergency, lock nearest 2 slots
        if ai_result.get('is_emergency', False):
            nearest_slots = self.find_nearest_slots(
                patient_timezone=patient_timezone,
                count=2
            )
            emergency_booking.locked_slots.set(nearest_slots)

            # Mark slots as temporarily locked
            for slot in nearest_slots:
                slot.notes = f"EMERGENCY_LOCKED:{emergency_booking.id}"
                slot.save()

        return emergency_booking

    def check_emergency_with_ai(self, symptoms_text):
        """
        Call AI emergency detection service (FastAPI)
        Returns: {is_emergency: bool, accuracy: float}
        """
        try:
            import requests

            # Call Emergency Detection AI service
            ai_service_url = f"{settings.AI_EMERGENCY_SERVICE_URL}/predict"

            response = requests.post(
                ai_service_url,
                json={'symptoms': symptoms_text},
                timeout=10
            )

            if response.status_code == 200:
                ai_result = response.json()
                return {
                    'is_emergency': ai_result.get('is_emergency', False),
                    'accuracy': ai_result.get('accuracy', 0.0),
                    'urgency_score': 5 if ai_result.get('is_emergency') else 3,
                }
            else:
                # Fallback if AI service fails
                return {
                    'is_emergency': False,
                    'accuracy': 0.0,
                    'urgency_score': 3,
                }
        except Exception as e:
            # Fallback if AI service is unavailable
            print(f"AI service error: {e}")
            return {
                'is_emergency': False,
                'accuracy': 0.0,
                'urgency_score': 3,
            }

    def find_nearest_slots(self, patient_timezone='UTC', count=2):
        """Find nearest available slots for emergency booking"""
        now = timezone.now()
        tomorrow = now + timedelta(days=1)

        # Get all available slots in the next 24 hours
        slots = ScheduleSlot.objects.filter(
            status='available',
            start_datetime__gte=now,
            start_datetime__lte=tomorrow,
            is_online=True
        ).order_by('start_datetime')[:count]

        return list(slots)


class EmergencyBookingResponseSerializer(serializers.ModelSerializer):
    """Response for emergency booking"""

    locked_slots = ScheduleSlotSerializer(many=True, read_only=True)
    time_remaining = serializers.SerializerMethodField()

    class Meta:
        model = EmergencyBooking
        fields = [
            'id', 'symptoms_text', 'ai_assessment',
            'is_emergency', 'urgency_score',
            'locked_slots', 'lock_expires_at', 'time_remaining',
            'is_active', 'created_at'
        ]

    def get_time_remaining(self, obj):
        """Get seconds remaining until lock expires"""
        if not obj.is_active:
            return 0
        delta = obj.lock_expires_at - timezone.now()
        return max(0, int(delta.total_seconds()))


class CancelAppointmentSerializer(serializers.Serializer):
    """Serializer for cancelling appointments"""

    reason = serializers.CharField(required=False, allow_blank=True)

    def update(self, instance, validated_data):
        """Cancel the appointment"""
        user = self.context['request'].user

        # Determine who is cancelling
        if user == instance.patient:
            cancelled_by = 'patient'
        elif user == instance.doctor:
            cancelled_by = 'doctor'
        else:
            raise serializers.ValidationError("Unauthorized to cancel this appointment")

        instance.cancel(
            cancelled_by=cancelled_by,
            reason=validated_data.get('reason', '')
        )

        return instance


class RescheduleAppointmentSerializer(serializers.Serializer):
    """Serializer for rescheduling appointments"""

    new_slot_id = serializers.UUIDField(required=True)
    reason = serializers.CharField(required=False, allow_blank=True)

    def validate_new_slot_id(self, value):
        """Validate new slot is available"""
        try:
            slot = ScheduleSlot.objects.get(id=value)
            if slot.status != 'available':
                raise serializers.ValidationError("This time slot is not available")
            if slot.start_datetime < timezone.now():
                raise serializers.ValidationError("Cannot book slots in the past")
        except ScheduleSlot.DoesNotExist:
            raise serializers.ValidationError("Invalid slot_id")
        return value

    def update(self, instance, validated_data):
        """Reschedule the appointment"""
        new_slot = ScheduleSlot.objects.get(id=validated_data['new_slot_id'])

        # Free old slot
        if instance.slot:
            instance.slot.status = 'available'
            instance.slot.save()

        # Update appointment
        instance.slot = new_slot
        instance.start_datetime = new_slot.start_datetime
        instance.end_datetime = new_slot.end_datetime
        instance.save()

        # Mark new slot as booked
        new_slot.status = 'booked'
        new_slot.save()

        return instance