from django.db import models
from django.utils import timezone
from users.models import User
from appointments.models import Appointment
import uuid


class Conversation(models.Model):
    """Chat conversation between doctor and patient"""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Participants - one doctor, one patient
    doctor = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='doctor_conversations',
        limit_choices_to={'role': 'doctor'}
    )
    patient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='patient_conversations',
        limit_choices_to={'role': 'patient'}
    )

    # Optional link to appointment
    appointment = models.ForeignKey(
        Appointment,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='conversations',
        help_text="Associated appointment (optional)"
    )

    # Status
    STATUS_CHOICES = [
        ('locked', 'Locked - Waiting for appointment'),
        ('active', 'Active - Chat in progress'),
        ('ended', 'Ended - Chat completed'),
        ('archived', 'Archived'),
    ]

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='active',
        db_index=True,
        help_text="Chat status"
    )
    is_active = models.BooleanField(default=True)

    # Chat timing
    chat_started_at = models.DateTimeField(null=True, blank=True)
    chat_ended_at = models.DateTimeField(null=True, blank=True)
    ended_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='ended_conversations',
        help_text="User who ended the chat (usually doctor)"
    )

    # Diagnosis (required when doctor ends chat)
    diagnosis = models.TextField(
        blank=True,
        help_text="Doctor's diagnosis at end of consultation"
    )
    diagnosis_completed_at = models.DateTimeField(null=True, blank=True)

    # Metadata
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    last_message_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'conversations'
        verbose_name = 'Conversation'
        verbose_name_plural = 'Conversations'
        ordering = ['-last_message_at', '-created_at']
        indexes = [
            models.Index(fields=['doctor', '-last_message_at']),
            models.Index(fields=['patient', '-last_message_at']),
            models.Index(fields=['is_active', '-last_message_at']),
        ]
        # Ensure unique conversation per doctor-patient pair
        constraints = [
            models.UniqueConstraint(
                fields=['doctor', 'patient'],
                name='unique_doctor_patient_conversation'
            )
        ]

    def __str__(self):
        doctor_name = self.doctor.profile.get_full_name() if hasattr(self.doctor, 'profile') else self.doctor.email
        patient_name = self.patient.profile.get_full_name() if hasattr(self.patient, 'profile') else self.patient.email
        return f"{doctor_name} ↔ {patient_name}"

    def get_other_participant(self, user):
        """Get the other participant in the conversation"""
        if user == self.doctor:
            return self.patient
        return self.doctor

    def get_unread_count(self, user):
        """Get unread message count for a user"""
        return self.messages.filter(is_read=False).exclude(sender=user).count()

    def is_unlocked(self):
        """Check if chat is unlocked based on appointment time"""
        if not self.appointment:
            return True  # No appointment, always unlocked

        if self.status == 'ended':
            return False  # Chat is ended, locked forever

        # Check if appointment time has arrived (with 5 min buffer)
        now = timezone.now()
        buffer = timezone.timedelta(minutes=5)
        return now >= (self.appointment.start_datetime - buffer)

    def can_send_message(self, user):
        """Check if user can send messages"""
        if self.status == 'ended':
            return False
        if self.status == 'locked':
            return False
        if not self.is_unlocked():
            return False
        return True

    def unlock_chat(self):
        """Unlock chat and mark as active"""
        if self.status == 'locked' and self.is_unlocked():
            self.status = 'active'
            self.chat_started_at = timezone.now()
            self.save(update_fields=['status', 'chat_started_at'])
            return True
        return False

    def end_chat(self, ended_by_user, diagnosis=''):
        """End the chat and mark appointment as completed"""
        self.status = 'ended'
        self.chat_ended_at = timezone.now()
        self.ended_by = ended_by_user
        self.diagnosis = diagnosis
        if diagnosis:
            self.diagnosis_completed_at = timezone.now()
        self.save(update_fields=[
            'status', 'chat_ended_at', 'ended_by',
            'diagnosis', 'diagnosis_completed_at'
        ])

        # Update the associated appointment to completed status
        if self.appointment:
            self.appointment.status = 'completed'
            self.appointment.completed_at = timezone.now()
            self.appointment.diagnosis = diagnosis
            self.appointment.save(update_fields=['status', 'completed_at', 'diagnosis'])


class Message(models.Model):
    """Chat message in a conversation"""

    MESSAGE_TYPE_CHOICES = [
        ('text', 'Text'),
        ('image', 'Image'),
        ('video', 'Video'),
        ('audio', 'Audio/Voice'),
        ('document', 'Document'),
        ('file', 'File'),
        ('system', 'System'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name='messages'
    )

    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='sent_messages'
    )

    # Message content
    message_type = models.CharField(
        max_length=10,
        choices=MESSAGE_TYPE_CHOICES,
        default='text'
    )
    content = models.TextField(help_text="Message text content")

    # Optional file attachment
    attachment_url = models.URLField(max_length=500, blank=True, null=True)
    attachment_name = models.CharField(max_length=255, blank=True)
    attachment_size = models.IntegerField(null=True, blank=True, help_text="File size in bytes")

    # Read status
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)

    # Metadata
    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    # For message editing
    is_edited = models.BooleanField(default=False)
    edited_at = models.DateTimeField(null=True, blank=True)

    # Soft delete
    is_deleted = models.BooleanField(default=False)
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'messages'
        verbose_name = 'Message'
        verbose_name_plural = 'Messages'
        ordering = ['created_at']
        indexes = [
            # For fetching conversation messages ordered by time
            models.Index(fields=['conversation', 'created_at', 'is_deleted'], name='msg_conv_time_idx'),
            # For counting unread messages
            models.Index(fields=['conversation', 'is_read', 'sender'], name='msg_unread_idx'),
            # For user's sent messages
            models.Index(fields=['sender', '-created_at'], name='msg_sender_time_idx'),
            # For marking messages as read
            models.Index(fields=['conversation', 'sender', 'is_read'], name='msg_read_status_idx'),
        ]

    def __str__(self):
        sender_name = self.sender.profile.get_full_name() if hasattr(self.sender, 'profile') else self.sender.email
        content_preview = self.content[:50] + '...' if len(self.content) > 50 else self.content
        return f"{sender_name}: {content_preview}"

    def mark_as_read(self):
        """Mark message as read"""
        if not self.is_read:
            self.is_read = True
            self.read_at = timezone.now()
            self.save(update_fields=['is_read', 'read_at'])

    def save(self, *args, **kwargs):
        """Update conversation's last_message_at when message is saved"""
        from django.db import transaction

        is_new = self.pk is None
        super().save(*args, **kwargs)

        # Only update conversation's last_message_at for new, non-deleted messages
        if is_new and not self.is_deleted:
            # Use select_for_update to prevent race conditions
            with transaction.atomic():
                conversation = Conversation.objects.select_for_update().get(
                    pk=self.conversation_id
                )
                # Only update if this message is newer
                if conversation.last_message_at is None or conversation.last_message_at < self.created_at:
                    conversation.last_message_at = self.created_at
                    conversation.save(update_fields=['last_message_at'])


class TypingIndicator(models.Model):
    """Track who is typing in a conversation"""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name='typing_indicators'
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='typing_in_conversations'
    )

    is_typing = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'typing_indicators'
        verbose_name = 'Typing Indicator'
        verbose_name_plural = 'Typing Indicators'
        unique_together = ['conversation', 'user']
        indexes = [
            # For checking active typing in conversation
            models.Index(fields=['conversation', 'is_typing'], name='typing_status_idx'),
        ]

    def __str__(self):
        user_name = self.user.profile.get_full_name() if hasattr(self.user, 'profile') else self.user.email
        return f"{user_name} typing in {self.conversation}"
