from rest_framework import viewsets, status, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db import transaction
from rest_framework.views import APIView
import os
from django.conf import settings
import uuid
from django.core.files.storage import default_storage
import mimetypes

from .models import Conversation, Message, TypingIndicator
from .serializers import (
    ConversationSerializer,
    ConversationListSerializer,
    MessageSerializer,
    MessageListSerializer,
    TypingIndicatorSerializer
)
from .throttles import (
    MessageRateThrottle,
    FileUploadRateThrottle,
    ConversationReadRateThrottle
)
from users.models import User
from rest_framework.parsers import MultiPartParser, FormParser


class ConversationViewSet(viewsets.ModelViewSet):
    """ViewSet for managing conversations"""
    permission_classes = [IsAuthenticated]
    serializer_class = ConversationSerializer
    throttle_classes = [ConversationReadRateThrottle]

    def get_queryset(self):
        """Get conversations for the current user - optimized to prevent N+1 queries"""
        from django.db.models import Count, Q, Prefetch

        user = self.request.user

        # Optimized queryset with annotations and prefetches
        queryset = Conversation.objects.select_related(
            'doctor',
            'doctor__profile',
            'patient',
            'patient__profile',
            'appointment',
            'ended_by',
            'ended_by__profile'
        ).prefetch_related(
            Prefetch(
                'messages',
                queryset=Message.objects.filter(is_deleted=False).select_related(
                    'sender', 'sender__profile'
                ).order_by('-created_at')[:1],
                to_attr='latest_message_list'
            )
        ).annotate(
            unread_count=Count(
                'messages',
                filter=Q(messages__is_read=False) & ~Q(messages__sender=user) & Q(messages__is_deleted=False)
            )
        )

        if user.is_doctor:
            return queryset.filter(doctor=user)
        elif user.is_patient:
            return queryset.filter(patient=user)

        return Conversation.objects.none()

    def get_serializer_class(self):
        """Use lightweight serializer for list view"""
        if self.action == 'list':
            return ConversationListSerializer
        return ConversationSerializer

    def perform_create(self, serializer):
        """Create conversation with validation"""
        user = self.request.user

        # Check if conversation already exists
        if user.is_doctor:
            patient_id = self.request.data.get('patient_id')
            if Conversation.objects.filter(doctor=user, patient_id=patient_id).exists():
                raise serializers.ValidationError(
                    "Conversation with this patient already exists"
                )
        elif user.is_patient:
            doctor_id = self.request.data.get('doctor_id')
            if Conversation.objects.filter(patient=user, doctor_id=doctor_id).exists():
                raise serializers.ValidationError(
                    "Conversation with this doctor already exists"
                )

        serializer.save()

    @action(detail=True, methods=['post'])
    def mark_as_read(self, request, pk=None):
        """Mark all messages in conversation as read"""
        conversation = self.get_object()
        unread_messages = conversation.messages.filter(
            is_read=False
        ).exclude(sender=request.user)

        count = unread_messages.count()
        unread_messages.update(is_read=True, read_at=timezone.now())

        return Response({
            'status': 'success',
            'marked_read': count
        })

    @action(detail=False, methods=['post'])
    def get_or_create(self, request):
        """Get or create a conversation with another user"""
        user = request.user
        other_user_id = request.data.get('other_user_id')

        if not other_user_id:
            return Response(
                {'error': 'other_user_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            other_user = User.objects.get(id=other_user_id)
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Determine roles
        if user.is_doctor and other_user.is_patient:
            conversation, created = Conversation.objects.get_or_create(
                doctor=user,
                patient=other_user
            )
        elif user.is_patient and other_user.is_doctor:
            conversation, created = Conversation.objects.get_or_create(
                doctor=other_user,
                patient=user
            )
        else:
            return Response(
                {'error': 'Conversations can only be between doctors and patients'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = self.get_serializer(conversation)
        return Response(
            {
                'conversation': serializer.data,
                'created': created
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )

    @action(detail=True, methods=['post'])
    def end_chat(self, request, pk=None):
        """End chat and submit diagnosis (doctor only)"""
        from channels.layers import get_channel_layer
        from asgiref.sync import async_to_sync

        conversation = self.get_object()
        user = request.user

        # Only doctors can end chats
        if user != conversation.doctor:
            return Response(
                {'error': 'Only the doctor can end the chat'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Check if diagnosis is provided
        diagnosis = request.data.get('diagnosis', '').strip()
        if not diagnosis:
            return Response(
                {'error': 'Diagnosis is required to end the chat'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # End the chat and create system message atomically
        with transaction.atomic():
            conversation.end_chat(ended_by_user=user, diagnosis=diagnosis)

            # Create system message about chat ending
            system_message = Message.objects.create(
                conversation=conversation,
                sender=user,
                content=f"🏁 **Chat Ended**\n\n**Diagnosis:**\n{diagnosis}\n\n_This consultation has been completed._",
                message_type='system'
            )

        # Broadcast chat ended status to WebSocket group
        channel_layer = get_channel_layer()
        conversation_group_name = f'chat_{conversation.id}'

        # Send conversation status update
        async_to_sync(channel_layer.group_send)(
            conversation_group_name,
            {
                'type': 'conversation_status_changed',
                'conversation_id': str(conversation.id),
                'status': conversation.status,
                'ended_by': str(user.id),
                'diagnosis': diagnosis
            }
        )

        serializer = self.get_serializer(conversation)
        return Response({
            'status': 'success',
            'message': 'Chat ended successfully',
            'conversation': serializer.data
        })

    @action(detail=True, methods=['post'])
    def check_unlock(self, request, pk=None):
        """Check if chat should be unlocked based on appointment time"""
        from channels.layers import get_channel_layer
        from asgiref.sync import async_to_sync

        conversation = self.get_object()

        if conversation.status == 'locked' and conversation.is_unlocked():
            was_unlocked = conversation.unlock_chat()
            if was_unlocked:
                # Create system message about unlocking
                Message.objects.create(
                    conversation=conversation,
                    sender=conversation.doctor,
                    content="🔓 **Chat Unlocked**\n\nThe appointment time has arrived. You can now start chatting.",
                    message_type='system'
                )

                # Broadcast conversation status change to WebSocket clients
                channel_layer = get_channel_layer()
                conversation_group_name = f'chat_{conversation.id}'

                async_to_sync(channel_layer.group_send)(
                    conversation_group_name,
                    {
                        'type': 'conversation_status_changed',
                        'conversation_id': str(conversation.id),
                        'status': conversation.status,
                        'unlocked': True
                    }
                )

        serializer = self.get_serializer(conversation)
        return Response(serializer.data)


class UnreadCountView(APIView):
    """Get total unread message count for authenticated user"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        # Get all conversations where user is a participant
        if user.is_doctor:
            conversations = Conversation.objects.filter(doctor=user)
        elif user.is_patient:
            conversations = Conversation.objects.filter(patient=user)
        else:
            return Response({'unread_count': 0})

        # Use aggregated query to count unread messages across all conversations
        # This prevents N+1 queries
        total_unread = Message.objects.filter(
            conversation__in=conversations,
            is_read=False,
            is_deleted=False
        ).exclude(sender=user).count()

        return Response({'unread_count': total_unread})


class MessageViewSet(viewsets.ModelViewSet):
    """ViewSet for managing messages"""
    permission_classes = [IsAuthenticated]
    serializer_class = MessageSerializer
    throttle_classes = [MessageRateThrottle]

    def get_queryset(self):
        """Get messages for conversations the user is part of - optimized"""
        user = self.request.user
        conversation_id = self.request.query_params.get('conversation_id')

        if conversation_id:
            # Filter messages for specific conversation
            conversation = get_object_or_404(Conversation, id=conversation_id)

            # Check user is part of conversation
            if user != conversation.doctor and user != conversation.patient:
                return Message.objects.none()

            # Order by -created_at for pagination (newest first for loading)
            return Message.objects.filter(
                conversation=conversation,
                is_deleted=False
            ).select_related(
                'sender',
                'sender__profile',
                'conversation',
                'conversation__doctor',
                'conversation__doctor__profile',
                'conversation__patient',
                'conversation__patient__profile'
            ).order_by('-created_at')

        # Return messages from all user's conversations
        if user.is_doctor:
            conversations = Conversation.objects.filter(doctor=user)
        elif user.is_patient:
            conversations = Conversation.objects.filter(patient=user)
        else:
            return Message.objects.none()

        return Message.objects.filter(
            conversation__in=conversations,
            is_deleted=False
        ).select_related(
            'sender',
            'sender__profile',
            'conversation'
        ).order_by('-created_at')

    def list(self, request, *args, **kwargs):
        """List messages with cursor-based pagination"""
        queryset = self.get_queryset()

        # Get pagination parameters
        limit = int(request.query_params.get('limit', 50))
        limit = min(limit, 100)  # Max 100 messages per request

        cursor = request.query_params.get('cursor')  # ISO timestamp

        # Apply cursor filter (load messages older than cursor)
        if cursor:
            try:
                from datetime import datetime
                cursor_dt = datetime.fromisoformat(cursor.replace('Z', '+00:00'))
                queryset = queryset.filter(created_at__lt=cursor_dt)
            except (ValueError, AttributeError):
                pass  # Invalid cursor, ignore

        # Fetch limit + 1 to check if there are more messages
        messages = list(queryset[:limit + 1])
        has_more = len(messages) > limit

        if has_more:
            messages = messages[:limit]

        # Serialize messages
        serializer = self.get_serializer(messages, many=True)

        # Get next cursor (oldest message timestamp)
        next_cursor = messages[-1].created_at.isoformat() if messages and has_more else None

        return Response({
            'results': serializer.data,
            'next_cursor': next_cursor,
            'has_more': has_more,
            'count': len(messages)
        })

    def get_serializer_class(self):
        """Use lightweight serializer for list view"""
        if self.action == 'list':
            return MessageListSerializer
        return MessageSerializer

    def perform_create(self, serializer):
        """Create message with validation"""
        conversation_id = self.request.data.get('conversation')
        conversation = get_object_or_404(Conversation, id=conversation_id)

        # Verify user is part of conversation
        user = self.request.user
        if user != conversation.doctor and user != conversation.patient:
            raise PermissionDenied("You are not part of this conversation")

        serializer.save(sender=user, conversation=conversation)

    @action(detail=True, methods=['post'])
    def mark_as_read(self, request, pk=None):
        """Mark a message as read"""
        message = self.get_object()

        # Only recipient can mark as read
        if message.sender == request.user:
            return Response(
                {'error': 'Cannot mark your own message as read'},
                status=status.HTTP_400_BAD_REQUEST
            )

        message.mark_as_read()
        serializer = self.get_serializer(message)
        return Response(serializer.data)

    @action(detail=True, methods=['patch'])
    def edit(self, request, pk=None):
        """Edit message content"""
        message = self.get_object()

        # Only sender can edit
        if message.sender != request.user:
            return Response(
                {'error': 'You can only edit your own messages'},
                status=status.HTTP_403_FORBIDDEN
            )

        new_content = request.data.get('content')
        if not new_content:
            return Response(
                {'error': 'Content is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        message.content = new_content
        message.is_edited = True
        message.edited_at = timezone.now()
        message.save(update_fields=['content', 'is_edited', 'edited_at'])

        serializer = self.get_serializer(message)
        return Response(serializer.data)

    @action(detail=True, methods=['delete'])
    def soft_delete(self, request, pk=None):
        """Soft delete a message"""
        message = self.get_object()

        # Only sender can delete
        if message.sender != request.user:
            return Response(
                {'error': 'You can only delete your own messages'},
                status=status.HTTP_403_FORBIDDEN
            )

        message.is_deleted = True
        message.deleted_at = timezone.now()
        message.save(update_fields=['is_deleted', 'deleted_at'])

        return Response({'status': 'Message deleted'})


class FileUploadView(APIView):
    """Upload files for chat messages"""

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    throttle_classes = [FileUploadRateThrottle]

    def post(self, request):
        file_obj = request.FILES.get('file')
        file_type = request.data.get('type')  # 'image', 'video', 'audio', 'document'

        if not file_obj:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        if not file_type:
            return Response({'error': 'No file type provided'}, status=status.HTTP_400_BAD_REQUEST)

        ext = os.path.splitext(file_obj.name)[1].lower()

        mime_type, _ = mimetypes.guess_type(file_obj.name)
        if ext == '.webm' and file_obj.content_type == 'audio/webm':
            mime_type = 'audio/webm'

        if not mime_type:
            return Response({'error': 'could not detect file type'}, status=status.HTTP_400_BAD_REQUEST)

        main, sub = mime_type.split("/")

        if main != file_type:
            return Response({
                'error': f'Wrong file type provided. Expected {file_type}, got {main}'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not self.is_valid_file(ext, file_type):
            return Response({'error': 'Invalid file type'}, status=status.HTTP_400_BAD_REQUEST)

        if file_obj.size > settings.MAX_FILE_SIZE.get(file_type, 10 * 1024 * 1024):
            return Response({'error': 'File too large'}, status=status.HTTP_400_BAD_REQUEST)

        # Generate unique filename
        filename = f"{uuid.uuid4()}{ext}"
        file_path = f"chat/{file_type}s/{filename}"

        # Save file
        try:
            saved_path = default_storage.save(file_path, file_obj)
            file_url = request.build_absolute_uri(default_storage.url(saved_path))
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'url': file_url,
            'filename': file_obj.name,
            'size': file_obj.size,
            'type': file_type
        })

    def is_valid_file(self, ext, file_type):
        valid_extensions = {
            'image': settings.ALLOWED_IMAGE_EXTENSIONS,
            'video': settings.ALLOWED_VIDEO_EXTENSIONS,
            'audio': settings.ALLOWED_AUDIO_EXTENSIONS,
            'document': settings.ALLOWED_DOCUMENT_EXTENSIONS,
        }
        return ext in valid_extensions.get(file_type, [])
