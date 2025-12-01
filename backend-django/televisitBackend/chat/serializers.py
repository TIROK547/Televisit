from rest_framework import serializers
from .models import Conversation, Message, TypingIndicator
from users.models import User, Profile


class UserBasicSerializer(serializers.ModelSerializer):
    """Basic user info for chat participants"""
    full_name = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'email', 'role', 'full_name', 'avatar']

    def get_full_name(self, obj):
        if hasattr(obj, 'profile'):
            return obj.profile.get_full_name() or obj.email
        return obj.email

    def get_avatar(self, obj):
        if hasattr(obj, 'profile') and obj.profile.avatar:
            return obj.profile.avatar
        return None


class MessageSerializer(serializers.ModelSerializer):
    """Serializer for chat messages"""
    sender = UserBasicSerializer(read_only=True)
    sender_id = serializers.UUIDField(write_only=True, required=False)

    class Meta:
        model = Message
        fields = [
            'id', 'conversation', 'sender', 'sender_id',
            'message_type', 'content',
            'attachment_url', 'attachment_name', 'attachment_size',
            'is_read', 'read_at',
            'is_edited', 'edited_at',
            'is_deleted', 'deleted_at',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'sender', 'is_read', 'read_at',
            'is_edited', 'edited_at',
            'is_deleted', 'deleted_at',
            'created_at', 'updated_at'
        ]

    def create(self, validated_data):
        # Set sender from request user
        validated_data['sender'] = self.context['request'].user
        return super().create(validated_data)


class MessageListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for listing messages"""
    sender = UserBasicSerializer(read_only=True)

    class Meta:
        model = Message
        fields = [
            'id', 'sender', 'message_type', 'content',
            'attachment_url', 'attachment_name',
            'is_read', 'created_at'
        ]


class ConversationSerializer(serializers.ModelSerializer):
    """Serializer for conversations"""
    doctor = UserBasicSerializer(read_only=True)
    patient = UserBasicSerializer(read_only=True)
    doctor_id = serializers.UUIDField(write_only=True, required=False)
    patient_id = serializers.UUIDField(write_only=True, required=False)
    other_participant = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            'id', 'doctor', 'patient', 'doctor_id', 'patient_id',
            'appointment', 'status', 'is_active',
            'chat_started_at', 'chat_ended_at', 'ended_by',
            'diagnosis', 'diagnosis_completed_at',
            'other_participant', 'unread_count', 'last_message',
            'created_at', 'updated_at', 'last_message_at'
        ]
        read_only_fields = [
            'id', 'created_at', 'updated_at', 'last_message_at',
            'chat_started_at', 'chat_ended_at', 'ended_by',
            'diagnosis_completed_at'
        ]

    def get_other_participant(self, obj):
        request = self.context.get('request')
        if request and request.user:
            other = obj.get_other_participant(request.user)
            return UserBasicSerializer(other).data
        return None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request and request.user:
            return obj.get_unread_count(request.user)
        return 0

    def get_last_message(self, obj):
        last_msg = obj.messages.filter(is_deleted=False).last()
        if last_msg:
            return MessageListSerializer(last_msg).data
        return None

    def create(self, validated_data):
        request = self.context['request']
        user = request.user

        # Determine doctor and patient
        if user.is_doctor:
            validated_data['doctor'] = user
            if 'patient_id' in validated_data:
                patient_id = validated_data.pop('patient_id')
                validated_data['patient'] = User.objects.get(id=patient_id, role='patient')
        elif user.is_patient:
            validated_data['patient'] = user
            if 'doctor_id' in validated_data:
                doctor_id = validated_data.pop('doctor_id')
                validated_data['doctor'] = User.objects.get(id=doctor_id, role='doctor')

        return super().create(validated_data)


class ConversationListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for listing conversations"""
    other_participant = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            'id', 'other_participant', 'unread_count',
            'last_message', 'last_message_at', 'is_active',
            'status', 'appointment', 'diagnosis'
        ]

    def get_other_participant(self, obj):
        request = self.context.get('request')
        if request and request.user:
            other = obj.get_other_participant(request.user)
            return UserBasicSerializer(other).data
        return None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request and request.user:
            return obj.get_unread_count(request.user)
        return 0

    def get_last_message(self, obj):
        last_msg = obj.messages.filter(is_deleted=False).last()
        if last_msg:
            return {
                'id': str(last_msg.id),
                'content': last_msg.content[:100],
                'message_type': last_msg.message_type,
                'created_at': last_msg.created_at,
                'is_read': last_msg.is_read
            }
        return None


class TypingIndicatorSerializer(serializers.ModelSerializer):
    """Serializer for typing indicators"""
    user = UserBasicSerializer(read_only=True)

    class Meta:
        model = TypingIndicator
        fields = ['id', 'conversation', 'user', 'is_typing', 'updated_at']
        read_only_fields = ['id', 'user', 'updated_at']
