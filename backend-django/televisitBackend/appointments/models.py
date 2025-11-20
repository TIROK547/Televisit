from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
from apps.users.models import User
from apps.doctors.models import ScheduleSlot, DoctorProfile
import uuid


class Appointment(models.Model):
    """Patient appointments with doctors"""

    STATUS_CHOICES = [
        ('pending', 'Pending Confirmation'),
        ('confirmed', 'Confirmed'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled_by_patient', 'Cancelled by Patient'),
        ('cancelled_by_doctor', 'Cancelled by Doctor'),
        ('no_show', 'No Show'),
    ]

    TYPE_CHOICES = [
        ('online', 'Online Video Call'),
        ('in_person', 'In-Person Visit'),
    ]

    URGENCY_CHOICES = [
        ('routine', 'Routine'),
        ('urgent', 'Urgent'),
        ('emergency', 'Emergency'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Participants
    patient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='patient_appointments',
        limit_choices_to={'role': 'patient'}
    )
    doctor = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='doctor_appointments',
        limit_choices_to={'role': 'doctor'}
    )

    # Scheduling
    slot = models.OneToOneField(
        ScheduleSlot,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='appointment'
    )
    start_datetime = models.DateTimeField(db_index=True)
    end_datetime = models.DateTimeField()

    # Patient's timezone for display
    patient_timezone = models.CharField(
        max_length=50,
        default='UTC',
        help_text="Patient's timezone (e.g., 'America/New_York', 'Asia/Tehran')"
    )

    # Type and Urgency
    appointment_type = models.CharField(
        max_length=20,
        choices=TYPE_CHOICES,
        default='online'
    )
    urgency = models.CharField(
        max_length=20,
        choices=URGENCY_CHOICES,
        default='routine',
        db_index=True
    )
    is_emergency_booking = models.BooleanField(
        default=False,
        help_text="Booked through emergency AI triage"
    )

    # Status
    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default='pending',
        db_index=True
    )

    # Chief Complaint & Symptoms
    chief_complaint = models.TextField(
        blank=True,
        help_text="Main reason for visit"
    )
    symptoms = models.JSONField(
        default=list,
        blank=True,
        help_text="List of symptoms described by patient"
    )

    # AI Triage Results (if used)
    triage_request_id = models.UUIDField(null=True, blank=True)
    ai_recommended_category = models.CharField(max_length=100, blank=True)
    ai_urgency_score = models.IntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        help_text="AI-assessed urgency (1=routine, 5=emergency)"
    )

    # Booking Source
    booking_method = models.CharField(
        max_length=20,
        choices=[
            ('manual', 'Manual Selection'),
            ('ai_recommended', 'AI Recommended'),
            ('emergency_ai', 'Emergency AI Triage'),
        ],
        default='manual'
    )

    # Payment
    price_paid = models.IntegerField(
        validators=[MinValueValidator(0)],
        help_text="Amount paid in cents"
    )
    currency = models.CharField(max_length=3, default='USD')
    payment_id = models.CharField(max_length=200, blank=True)
    payment_status = models.CharField(
        max_length=20,
        choices=[
            ('pending', 'Pending'),
            ('completed', 'Completed'),
            ('failed', 'Failed'),
            ('refunded', 'Refunded'),
        ],
        default='pending'
    )

    # Video Call Info (for online appointments)
    video_room_url = models.URLField(max_length=500, blank=True, null=True)
    video_room_id = models.CharField(max_length=100, blank=True)

    # Notes
    patient_notes = models.TextField(
        blank=True,
        help_text="Additional notes from patient"
    )
    doctor_notes = models.TextField(
        blank=True,
        help_text="Private notes from doctor"
    )

    # Prescription & Follow-up
    prescription = models.TextField(blank=True)
    diagnosis = models.TextField(blank=True)
    follow_up_required = models.BooleanField(default=False)
    follow_up_date = models.DateField(null=True, blank=True)

    # Cancellation
    cancellation_reason = models.TextField(blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    # Reminders
    reminder_sent_24h = models.BooleanField(default=False)
    reminder_sent_1h = models.BooleanField(default=False)

    # Metadata
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'appointments'
        verbose_name = 'Appointment'
        verbose_name_plural = 'Appointments'
        ordering = ['-start_datetime']
        indexes = [
            models.Index(fields=['patient', 'status', '-start_datetime']),
            models.Index(fields=['doctor', 'status', '-start_datetime']),
            models.Index(fields=['status', 'start_datetime']),
            models.Index(fields=['urgency', 'start_datetime']),
        ]

    def __str__(self):
        return f"{self.patient.profile.get_full_name()} → {self.doctor.profile.get_full_name()} ({self.start_datetime})"

    @property
    def duration_minutes(self):
        """Get appointment duration in minutes"""
        delta = self.end_datetime - self.start_datetime
        return int(delta.total_seconds() / 60)

    @property
    def price_display(self):
        """Convert cents to dollars for display"""
        return self.price_paid / 100

    @property
    def is_upcoming(self):
        """Check if appointment is in the future"""
        return self.start_datetime > timezone.now() and self.status in ['pending', 'confirmed']

    @property
    def is_past(self):
        """Check if appointment is in the past"""
        return self.start_datetime < timezone.now()

    @property
    def can_cancel(self):
        """Check if appointment can be cancelled"""
        # Can cancel if it's at least 2 hours away and not completed
        if self.status in ['completed', 'cancelled_by_patient', 'cancelled_by_doctor']:
            return False
        time_until = self.start_datetime - timezone.now()
        return time_until.total_seconds() > 7200  # 2 hours

    @property
    def can_reschedule(self):
        """Check if appointment can be rescheduled"""
        return self.can_cancel and self.status == 'confirmed'

    def cancel(self, cancelled_by, reason=''):
        """Cancel the appointment"""
        if cancelled_by == 'patient':
            self.status = 'cancelled_by_patient'
        elif cancelled_by == 'doctor':
            self.status = 'cancelled_by_doctor'

        self.cancellation_reason = reason
        self.cancelled_at = timezone.now()
        self.save()

        # Free up the slot
        if self.slot:
            self.slot.status = 'available'
            self.slot.save()

    def confirm(self):
        """Confirm the appointment"""
        self.status = 'confirmed'
        self.save()

        # Mark slot as booked
        if self.slot:
            self.slot.status = 'booked'
            self.slot.save()

    def complete(self):
        """Mark appointment as completed"""
        self.status = 'completed'
        self.completed_at = timezone.now()
        self.save()

        # Mark slot as completed
        if self.slot:
            self.slot.status = 'completed'
            self.slot.save()

        # Update doctor stats
        doctor_profile = DoctorProfile.objects.get(user=self.doctor)
        doctor_profile.total_appointments += 1
        doctor_profile.save(update_fields=['total_appointments'])


class EmergencyBooking(models.Model):
    """Track emergency bookings with locked slots"""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    patient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='emergency_bookings'
    )

    # AI Assessment
    symptoms_text = models.TextField()
    ai_assessment = models.JSONField(
        help_text="AI emergency detection results"
    )
    is_emergency = models.BooleanField(default=False)
    urgency_score = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )

    # Locked Slots
    locked_slots = models.ManyToManyField(
        ScheduleSlot,
        related_name='emergency_locks',
        blank=True
    )
    lock_expires_at = models.DateTimeField(
        help_text="When the slot locks expire (15 minutes)"
    )

    # Result
    appointment = models.OneToOneField(
        Appointment,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='emergency_booking_record'
    )

    # Status
    is_active = models.BooleanField(default=True)
    is_completed = models.BooleanField(default=False)

    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'emergency_bookings'
        ordering = ['-created_at']

    def __str__(self):
        return f"Emergency: {self.patient.email} - {self.urgency_score}/5"

    def release_locks(self):
        """Release all locked slots"""
        self.locked_slots.clear()
        self.is_active = False
        self.save()


class AppointmentNote(models.Model):
    """Additional notes added during/after appointment"""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    appointment = models.ForeignKey(
        Appointment,
        on_delete=models.CASCADE,
        related_name='notes'
    )
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    note = models.TextField()
    is_private = models.BooleanField(
        default=True,
        help_text="Private notes only visible to doctor"
    )
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'appointment_notes'
        ordering = ['created_at']

    def __str__(self):
        return f"Note by {self.author.email} at {self.created_at}"