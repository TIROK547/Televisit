from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import Group
from django.utils.html import format_html
from .models import User, Profile, EmailVerificationToken, PasswordResetToken

# Unregister the Group model from admin (optional - only if you're not using it)
# admin.site.unregister(Group)


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Admin interface for User model"""

    list_display = ['email', 'role', 'is_active', 'is_verified', 'created_at', 'last_login']
    list_filter = ['role', 'is_active', 'is_verified', 'is_staff', 'created_at']
    search_fields = ['email', 'profile__first_name', 'profile__last_name', 'profile__phone']
    ordering = ['-created_at']

    fieldsets = (
        ('Authentication', {
            'fields': ('email', 'password')
        }),
        ('Personal info', {
            'fields': ('role',)
        }),
        ('Permissions', {
            'fields': ('is_active', 'is_verified', 'is_staff', 'is_superuser', 'groups', 'user_permissions')
        }),
        ('Important dates', {
            'fields': ('last_login', 'created_at', 'updated_at')
        }),
    )

    readonly_fields = ['created_at', 'updated_at', 'last_login']

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'password1', 'password2', 'role', 'is_active', 'is_verified'),
        }),
    )

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('profile')


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    """Admin interface for Profile model"""

    list_display = ['user_email', 'full_name', 'phone', 'city', 'country', 'created_at']
    list_filter = ['gender', 'language_preference', 'country', 'created_at']
    search_fields = ['user__email', 'first_name', 'last_name', 'phone', 'city']
    ordering = ['-created_at']

    fieldsets = (
        ('User', {
            'fields': ('user',)
        }),
        ('Personal Information', {
            'fields': ('first_name', 'last_name', 'phone', 'date_of_birth', 'gender')
        }),
        ('Contact', {
            'fields': ('address_line1', 'address_line2', 'city', 'state', 'country', 'postal_code')
        }),
        ('Location', {
            'fields': ('latitude', 'longitude')
        }),
        ('Profile', {
            'fields': ('avatar', 'bio')
        }),
        ('Preferences', {
            'fields': ('language_preference', 'timezone')
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at')
        }),
    )

    readonly_fields = ['created_at', 'updated_at']

    def user_email(self, obj):
        return obj.user.email

    user_email.short_description = 'Email'
    user_email.admin_order_field = 'user__email'

    def full_name(self, obj):
        return obj.get_full_name() or '-'

    full_name.short_description = 'Full Name'


@admin.register(EmailVerificationToken)
class EmailVerificationTokenAdmin(admin.ModelAdmin):
    """Admin interface for EmailVerificationToken model"""

    list_display = ['user', 'token_short', 'created_at', 'expires_at', 'is_used', 'is_valid_status']
    list_filter = ['is_used', 'created_at', 'expires_at']
    search_fields = ['user__email', 'token']
    ordering = ['-created_at']
    readonly_fields = ['token', 'created_at', 'expires_at', 'is_valid_status']

    fieldsets = (
        ('User', {
            'fields': ('user',)
        }),
        ('Token', {
            'fields': ('token', 'is_used')
        }),
        ('Validity', {
            'fields': ('created_at', 'expires_at', 'is_valid_status')
        }),
    )

    def token_short(self, obj):
        return f"{str(obj.token)[:8]}..."

    token_short.short_description = 'Token'

    def is_valid_status(self, obj):
        if obj.is_valid():
            return format_html('<span style="color: green;">✓ Valid</span>')
        return format_html('<span style="color: red;">✗ Invalid/Expired</span>')

    is_valid_status.short_description = 'Status'


@admin.register(PasswordResetToken)
class PasswordResetTokenAdmin(admin.ModelAdmin):
    """Admin interface for PasswordResetToken model"""

    list_display = ['user', 'token_short', 'created_at', 'expires_at', 'is_used', 'is_valid_status']
    list_filter = ['is_used', 'created_at', 'expires_at']
    search_fields = ['user__email', 'token']
    ordering = ['-created_at']
    readonly_fields = ['token', 'created_at', 'expires_at', 'is_valid_status']

    fieldsets = (
        ('User', {
            'fields': ('user',)
        }),
        ('Token', {
            'fields': ('token', 'is_used')
        }),
        ('Validity', {
            'fields': ('created_at', 'expires_at', 'is_valid_status')
        }),
    )

    def token_short(self, obj):
        return f"{str(obj.token)[:8]}..."

    token_short.short_description = 'Token'

    def is_valid_status(self, obj):
        if obj.is_valid():
            return format_html('<span style="color: green;">✓ Valid</span>')
        return format_html('<span style="color: red;">✗ Invalid/Expired</span>')

    is_valid_status.short_description = 'Status'