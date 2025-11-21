from django.contrib import admin
from django.utils.html import format_html
from .models import Category, DoctorProfile, ScheduleSlot


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    """Admin for medical categories"""

    list_display = ['name', 'name_fa', 'slug', 'icon', 'doctor_count', 'is_active', 'order']
    list_filter = ['is_active', 'created_at']
    search_fields = ['name', 'name_fa', 'slug', 'description']
    prepopulated_fields = {'slug': ('name',)}
    ordering = ['order', 'name']

    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'name_fa', 'slug', 'description', 'icon')
        }),
        ('Settings', {
            'fields': ('is_active', 'order')
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    readonly_fields = ['created_at', 'updated_at']

    def doctor_count(self, obj):
        count = obj.doctors.filter(license_verified=True).count()
        return format_html(
            '<span style="color: {};">{}</span>',
            'green' if count > 0 else 'gray',
            count
        )

    doctor_count.short_description = 'Verified Doctors'


@admin.register(DoctorProfile)
class DoctorProfileAdmin(admin.ModelAdmin):
    """Admin for doctor profiles"""

    list_display = [
        'doctor_name', 'email', 'license_status',
        'rating_display', 'total_appointments',
        'online_status', 'accepting_status', 'featured_badge'
    ]
    list_filter = [
        'license_verified', 'is_accepting_patients', 'is_featured',
        'is_available_online', 'is_available_in_person',
        'experience_years', 'created_at'
    ]
    search_fields = [
        'user__email', 'user__profile__first_name', 'user__profile__last_name',
        'medical_license_number', 'bio', 'qualifications'
    ]
    filter_horizontal = ['categories']
    ordering = ['-created_at']

    fieldsets = (
        ('Doctor Information', {
            'fields': ('user', 'categories')
        }),
        ('License & Verification', {
            'fields': (
                'medical_license_number', 'license_verified',
                'license_document'
            )
        }),
        ('Professional Details', {
            'fields': (
                'qualifications', 'experience_years', 'bio', 'languages'
            )
        }),
        ('Availability', {
            'fields': (
                'is_available_online', 'is_available_in_person',
                'is_accepting_patients'
            )
        }),
        ('Pricing', {
            'fields': (
                'price_per_visit_online', 'price_per_visit_in_person',
                'currency'
            )
        }),
        ('Clinic Location', {
            'fields': (
                'clinic_name', 'clinic_address', 'clinic_city',
                'clinic_state', 'clinic_country', 'clinic_postal_code',
                'latitude', 'longitude'
            ),
            'classes': ('collapse',)
        }),
        ('Stats & Ratings', {
            'fields': (
                'rating_average', 'rating_count', 'total_appointments'
            )
        }),
        ('Featured', {
            'fields': ('is_featured',)
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    readonly_fields = [
        'rating_average', 'rating_count', 'total_appointments',
        'created_at', 'updated_at'
    ]

    def doctor_name(self, obj):
        return f"Dr. {obj.user.profile.get_full_name()}"

    doctor_name.short_description = 'Doctor'
    doctor_name.admin_order_field = 'user__profile__first_name'

    def email(self, obj):
        return obj.user.email

    email.admin_order_field = 'user__email'

    def license_status(self, obj):
        if obj.license_verified:
            return format_html(
                '<span style="color: green; font-weight: bold;">✓ Verified</span>'
            )
        return format_html(
            '<span style="color: orange; font-weight: bold;">⚠ Pending</span>'
        )

    license_status.short_description = 'License'

    def rating_display(self, obj):
        stars = '⭐' * int(obj.rating_average)
        rating = f"{obj.rating_average:.1f}"
        return format_html(
            '{} <small>({}/5)</small>',
            stars,
            rating
        )

    rating_display.short_description = 'Rating'
    rating_display.admin_order_field = 'rating_average'

    def online_status(self, obj):
        if obj.is_available_online:
            return format_html('<span style="color: green;">● Online</span>')
        return format_html('<span style="color: gray;">○ Offline</span>')

    online_status.short_description = 'Online'

    def accepting_status(self, obj):
        if obj.is_accepting_patients:
            return format_html('<span style="color: green;">✓</span>')
        return format_html('<span style="color: red;">✗</span>')

    accepting_status.short_description = 'Accepting'

    def featured_badge(self, obj):
        if obj.is_featured:
            return format_html('<span style="color: gold;">★ Featured</span>')
        return '-'

    featured_badge.short_description = 'Featured'

    actions = ['verify_license', 'unverify_license', 'make_featured', 'remove_featured']

    def verify_license(self, request, queryset):
        updated = queryset.update(license_verified=True)
        self.message_user(request, f'{updated} doctors verified')

    verify_license.short_description = 'Verify selected doctors'

    def unverify_license(self, request, queryset):
        updated = queryset.update(license_verified=False)
        self.message_user(request, f'{updated} doctors unverified')

    unverify_license.short_description = 'Unverify selected doctors'

    def make_featured(self, request, queryset):
        updated = queryset.update(is_featured=True)
        self.message_user(request, f'{updated} doctors marked as featured')

    make_featured.short_description = 'Mark as featured'

    def remove_featured(self, request, queryset):
        updated = queryset.update(is_featured=False)
        self.message_user(request, f'{updated} doctors removed from featured')

    remove_featured.short_description = 'Remove from featured'


@admin.register(ScheduleSlot)
class ScheduleSlotAdmin(admin.ModelAdmin):
    """Admin for schedule slots"""

    list_display = [
        'doctor_name', 'start_datetime', 'duration_display',
        'slot_type', 'status_badge', 'price_display'
    ]
    list_filter = [
        'status', 'is_online', 'is_in_person',
        'start_datetime', 'created_at'
    ]
    search_fields = [
        'doctor__email', 'doctor__profile__first_name',
        'doctor__profile__last_name', 'notes'
    ]
    date_hierarchy = 'start_datetime'
    ordering = ['-start_datetime']

    fieldsets = (
        ('Doctor & Time', {
            'fields': ('doctor', 'start_datetime', 'end_datetime')
        }),
        ('Type & Availability', {
            'fields': ('is_online', 'is_in_person', 'status')
        }),
        ('Pricing', {
            'fields': ('price',)
        }),
        ('Notes', {
            'fields': ('notes',),
            'classes': ('collapse',)
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    readonly_fields = ['created_at', 'updated_at']

    def doctor_name(self, obj):
        return obj.doctor.profile.get_full_name()

    doctor_name.short_description = 'Doctor'
    doctor_name.admin_order_field = 'doctor__profile__first_name'

    def duration_display(self, obj):
        return f"{obj.duration_minutes} min"

    duration_display.short_description = 'Duration'

    def slot_type(self, obj):
        types = []
        if obj.is_online:
            types.append('Online')
        if obj.is_in_person:
            types.append('In-Person')
        return ', '.join(types) if types else '-'

    slot_type.short_description = 'Type'

    def status_badge(self, obj):
        colors = {
            'available': 'green',
            'booked': 'blue',
            'completed': 'gray',
            'cancelled': 'red'
        }
        return format_html(
            '<span style="color: {}; font-weight: bold;">{}</span>',
            colors.get(obj.status, 'black'),
            obj.get_status_display()
        )

    status_badge.short_description = 'Status'

    def price_display(self, obj):
        return f"${obj.price / 100:.2f}"

    price_display.short_description = 'Price'
    price_display.admin_order_field = 'price'

    actions = ['mark_available', 'mark_cancelled']

    def mark_available(self, request, queryset):
        updated = queryset.filter(status='cancelled').update(status='available')
        self.message_user(request, f'{updated} slots marked as available')

    mark_available.short_description = 'Mark as available'

    def mark_cancelled(self, request, queryset):
        updated = queryset.exclude(status='booked').update(status='cancelled')
        self.message_user(request, f'{updated} slots cancelled')

    mark_cancelled.short_description = 'Cancel slots'