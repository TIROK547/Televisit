from django.contrib import admin
from .models import Conversation, Message, TypingIndicator


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ('id', 'doctor', 'patient', 'appointment', 'is_active', 'last_message_at', 'created_at')
    list_filter = ('is_active', 'created_at', 'last_message_at')
    search_fields = ('doctor__email', 'patient__email', 'id')
    readonly_fields = ('id', 'created_at', 'updated_at', 'last_message_at')
    raw_id_fields = ('doctor', 'patient', 'appointment')
    date_hierarchy = 'created_at'

    fieldsets = (
        ('Participants', {
            'fields': ('doctor', 'patient', 'appointment')
        }),
        ('Status', {
            'fields': ('is_active',)
        }),
        ('Metadata', {
            'fields': ('id', 'created_at', 'updated_at', 'last_message_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'conversation', 'sender', 'message_type', 'is_read', 'is_deleted', 'created_at')
    list_filter = ('message_type', 'is_read', 'is_deleted', 'created_at')
    search_fields = ('content', 'sender__email', 'conversation__id')
    readonly_fields = ('id', 'created_at', 'updated_at', 'read_at', 'edited_at', 'deleted_at')
    raw_id_fields = ('conversation', 'sender')
    date_hierarchy = 'created_at'

    fieldsets = (
        ('Message Info', {
            'fields': ('conversation', 'sender', 'message_type', 'content')
        }),
        ('Attachment', {
            'fields': ('attachment_url', 'attachment_name', 'attachment_size'),
            'classes': ('collapse',)
        }),
        ('Status', {
            'fields': ('is_read', 'read_at', 'is_edited', 'edited_at', 'is_deleted', 'deleted_at')
        }),
        ('Metadata', {
            'fields': ('id', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(TypingIndicator)
class TypingIndicatorAdmin(admin.ModelAdmin):
    list_display = ('id', 'conversation', 'user', 'is_typing', 'updated_at')
    list_filter = ('is_typing', 'updated_at')
    search_fields = ('user__email', 'conversation__id')
    readonly_fields = ('id', 'updated_at')
    raw_id_fields = ('conversation', 'user')
