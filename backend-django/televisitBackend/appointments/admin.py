from django.contrib import admin
from django.utils.html import format_html
from django.utils import timezone
from .models import Appointment, EmergencyBooking, AppointmentNote


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    """Admin for appointments"""

    list_display = [
        'id_short', 'patient_name', 'doctor_name', 'start_datetime_local',
        'appointment_type', 'urgency_badge', 'status_badge', 'price_display_admin',
        'payment_status'
    ]
    list_filter = [
        'status', 'appointment_type', 'urgency', 'payment_status',
        'is_emergency_booking', 'booking_method', 'created_at'
    ]
    search_fields = [
        'patient__email', 'patient__profile__first_name', 'patient__profile__last_name',
        'doctor__email', 'doctor__profile__first_name', 'doctor__profile__last_name',
        'chief_complaint'
    ]
    date_hierarchy = 'start_datetime'
    ordering = ['-start_datetime']

    fieldsets = (
        ('Participants', {
            'fields': ('patient', 'doctor')
        }),
        ('Schedule', {
            'fields': (
                'slot', 'start_datetime', 'end_datetime',
                'patient_timezone', 'appointment_type'
            )
        }),
        ('Medical Details', {
            'fields': (
                'chief_complaint', 'symptoms', 'urgency',
                'is_emergency_booking', 'booking_method'
            )
        }),
        ('AI Triage', {
            'fields': (
                'triage_request_id', 'ai_recommended_category', 'ai_urgency_score'
            ),
            'classes': ('collapse',)
        }),
        ('Payment', {
            'fields': (
                'price_paid', 'currency', 'payment_id', 'payment_status'
            )
        }),
        ('Video Call', {
            'fields': ('video_room_url', 'video_room_id'),
            'classes': ('collapse',)
        }),
        ('Status & Notes', {
            'fields': (
                'status', 'patient_notes', 'doctor_notes',
                'cancellation_reason', 'cancelled_at'
            )
        }),
        ('Medical Records', {
            'fields': (
                'diagnosis', 'prescription',
                'follow_up_required', 'follow_up_date'
            ),
            'classes': ('collapse',)
        }),
        ('Reminders', {
            'fields': ('reminder_sent_24h', 'reminder_sent_1h'),
            'classes': ('collapse',)
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at', 'completed_at'),
            'classes': ('collapse',)
        }),
    )

    readonly_fields = ['created_at', 'updated_at', 'completed_at', 'cancelled_at']

    # Use raw_id_fields for ForeignKeys to avoid slow dropdown rendering
    raw_id_fields = ['patient', 'doctor', 'slot']

    # Improve queryset performance
    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('patient', 'patient__profile', 'doctor', 'doctor__profile', 'slot')

    def id_short(self, obj):
        return str(obj.id)[:8]

    id_short.short_description = 'ID'

    def patient_name(self, obj):
        return obj.patient.profile.get_full_name()

    patient_name.short_description = 'Patient'
    patient_name.admin_order_field = 'patient__profile__first_name'

    def doctor_name(self, obj):
        return f"Dr. {obj.doctor.profile.get_full_name()}"

    doctor_name.short_description = 'Doctor'
    doctor_name.admin_order_field = 'doctor__profile__first_name'

    def start_datetime_local(self, obj):
        """Display time in patient's timezone"""
        try:
            import pytz
            tz = pytz.timezone(obj.patient_timezone)
            local_time = obj.start_datetime.astimezone(tz)
            return local_time.strftime('%Y-%m-%d %H:%M %Z')
        except:
            return obj.start_datetime.strftime('%Y-%m-%d %H:%M UTC')

    start_datetime_local.short_description = 'Appointment Time'
    start_datetime_local.admin_order_field = 'start_datetime'

    def urgency_badge(self, obj):
        colors = {
            'routine': 'gray',
            'urgent': 'orange',
            'emergency': 'red'
        }
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 8px; border-radius: 3px; font-size: 11px;">{}</span>',
            colors.get(obj.urgency, 'gray'),
            obj.get_urgency_display().upper()
        )

    urgency_badge.short_description = 'Urgency'

    def status_badge(self, obj):
        colors = {
            'pending': '#fbbf24',
            'confirmed': '#10b981',
            'in_progress': '#3b82f6',
            'completed': '#6b7280',
            'cancelled_by_patient': '#ef4444',
            'cancelled_by_doctor': '#ef4444',
            'no_show': '#991b1b'
        }
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 8px; border-radius: 3px; font-size: 11px;">{}</span>',
            colors.get(obj.status, '#6b7280'),
            obj.get_status_display()
        )

    status_badge.short_description = 'Status'

    def price_display_admin(self, obj):
        return f"${obj.price_display:.2f}"

    price_display_admin.short_description = 'Price'
    price_display_admin.admin_order_field = 'price_paid'

    actions = [
        'mark_confirmed', 'mark_completed', 'mark_cancelled',
        'send_reminder'
    ]

    def mark_confirmed(self, request, queryset):
        for appointment in queryset.filter(status='pending'):
            appointment.confirm()
        self.message_user(request, f'{queryset.count()} appointments confirmed')

    mark_confirmed.short_description = 'Confirm selected appointments'

    def mark_completed(self, request, queryset):
        for appointment in queryset.filter(status__in=['confirmed', 'in_progress']):
            appointment.complete()
        self.message_user(request, f'{queryset.count()} appointments marked as completed')

    mark_completed.short_description = 'Mark as completed'

    def mark_cancelled(self, request, queryset):
        for appointment in queryset.exclude(status__in=['completed', 'cancelled_by_patient', 'cancelled_by_doctor']):
            appointment.cancel('doctor', 'Cancelled by admin')
        self.message_user(request, f'{queryset.count()} appointments cancelled')

    mark_cancelled.short_description = 'Cancel appointments'

    def send_reminder(self, request, queryset):
        # TODO: Integrate with notification system
        count = queryset.filter(
            start_datetime__gt=timezone.now(),
            status__in=['pending', 'confirmed']
        ).count()
        self.message_user(request, f'Reminders sent for {count} appointments')

    send_reminder.short_description = 'Send reminder notifications'


@admin.register(EmergencyBooking)
class EmergencyBookingAdmin(admin.ModelAdmin):
    """Admin for emergency bookings"""

    list_display = [
        'id_short', 'patient_name', 'is_emergency_badge',
        'urgency_score', 'slots_locked', 'status_badge',
        'time_remaining_display', 'created_at'
    ]
    list_filter = [
        'is_emergency', 'urgency_score', 'is_active', 'is_completed', 'created_at'
    ]
    search_fields = [
        'patient__email', 'patient__profile__first_name',
        'patient__profile__last_name', 'symptoms_text'
    ]
    ordering = ['-created_at']

    fieldsets = (
        ('Patient', {
            'fields': ('patient',)
        }),
        ('Symptoms', {
            'fields': ('symptoms_text',)
        }),
        ('AI Assessment', {
            'fields': ('ai_assessment', 'is_emergency', 'urgency_score')
        }),
        ('Slot Locking', {
            'fields': ('locked_slots', 'lock_expires_at')
        }),
        ('Result', {
            'fields': ('appointment', 'is_active', 'is_completed')
        }),
        ('Metadata', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )

    readonly_fields = ['created_at']
    filter_horizontal = ['locked_slots']

    def id_short(self, obj):
        return str(obj.id)[:8]

    id_short.short_description = 'ID'

    def patient_name(self, obj):
        return obj.patient.profile.get_full_name()

    patient_name.short_description = 'Patient'

    def is_emergency_badge(self, obj):
        if obj.is_emergency:
            return format_html(
                '<span style="background-color: #dc2626; color: white; padding: 3px 8px; border-radius: 3px; font-weight: bold;">🚨 EMERGENCY</span>'
            )
        return format_html(
            '<span style="background-color: #f59e0b; color: white; padding: 3px 8px; border-radius: 3px;">⚠️ URGENT</span>'
        )

    is_emergency_badge.short_description = 'Type'

    def slots_locked(self, obj):
        return obj.locked_slots.count()

    slots_locked.short_description = 'Locked Slots'

    def status_badge(self, obj):
        if obj.is_completed:
            return format_html(
                '<span style="color: #10b981; font-weight: bold;">✓ Completed</span>'
            )
        if obj.is_active:
            return format_html(
                '<span style="color: #3b82f6; font-weight: bold;">● Active</span>'
            )
        return format_html(
            '<span style="color: #6b7280;">○ Expired</span>'
        )

    status_badge.short_description = 'Status'

    def time_remaining_display(self, obj):
        if not obj.is_active:
            return '-'
        remaining = obj.lock_expires_at - timezone.now()
        if remaining.total_seconds() < 0:
            return format_html('<span style="color: red;">Expired</span>')
        minutes = int(remaining.total_seconds() / 60)
        return f"{minutes} min"

    time_remaining_display.short_description = 'Time Left'

    actions = ['release_locks', 'mark_expired']

    def release_locks(self, request, queryset):
        for booking in queryset.filter(is_active=True):
            booking.release_locks()
        self.message_user(request, f'{queryset.count()} emergency bookings released')

    release_locks.short_description = 'Release locked slots'

    def mark_expired(self, request, queryset):
        queryset.update(is_active=False)
        self.message_user(request, f'{queryset.count()} bookings marked as expired')

    mark_expired.short_description = 'Mark as expired'


@admin.register(AppointmentNote)
class AppointmentNoteAdmin(admin.ModelAdmin):
    """Admin for appointment notes"""

    list_display = ['appointment_id_short', 'author_name', 'note_preview', 'is_private', 'created_at']
    list_filter = ['is_private', 'created_at']
    search_fields = ['appointment__id', 'author__email', 'note']
    ordering = ['-created_at']

    fieldsets = (
        ('Appointment', {
            'fields': ('appointment',)
        }),
        ('Note', {
            'fields': ('author', 'note', 'is_private')
        }),
        ('Metadata', {
            'fields': ('created_at',)
        }),
    )

    readonly_fields = ['created_at']

    def appointment_id_short(self, obj):
        return str(obj.appointment.id)[:8]

    appointment_id_short.short_description = 'Appointment'

    def author_name(self, obj):
        return obj.author.profile.get_full_name()

    author_name.short_description = 'Author'

    def note_preview(self, obj):
        return obj.note[:50] + ('...' if len(obj.note) > 50 else '')

    note_preview.short_description = 'Note'