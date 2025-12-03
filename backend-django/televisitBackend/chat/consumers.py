import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken
from .models import Conversation, Message, TypingIndicator
from users.models import User


class ChatConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer for real-time chat"""

    async def connect(self):
        """Handle WebSocket connection"""
        self.conversation_id = self.scope['url_route']['kwargs']['conversation_id']
        self.conversation_group_name = f'chat_{self.conversation_id}'
        self.user = None

        # Authenticate user via JWT token
        token = self.scope.get('query_string', b'').decode('utf-8')
        if token.startswith('token='):
            token = token.split('token=')[1]

        try:
            # Validate JWT token
            access_token = AccessToken(token)
            user_id = access_token['user_id']
            self.user = await self.get_user(user_id)

            if not self.user:
                await self.close(code=4001)
                return

            # Verify user is part of conversation
            is_participant = await self.verify_participant()
            if not is_participant:
                await self.close(code=4003)
                return

            # Join conversation group
            await self.channel_layer.group_add(
                self.conversation_group_name,
                self.channel_name
            )

            await self.accept()

            # Send connection confirmation
            await self.send(text_data=json.dumps({
                'type': 'connection_established',
                'message': 'Connected to chat'
            }))

        except (TokenError, InvalidToken, KeyError):
            await self.close(code=4001)

    async def disconnect(self, close_code):
        """Handle WebSocket disconnection"""
        if hasattr(self, 'conversation_group_name'):
            # Leave conversation group
            await self.channel_layer.group_discard(
                self.conversation_group_name,
                self.channel_name
            )

            # Clear typing indicator
            if self.user:
                await self.clear_typing_indicator()

    async def receive(self, text_data):
        """Handle incoming WebSocket messages"""
        try:
            data = json.loads(text_data)
            message_type = data.get('type')

            if message_type == 'chat_message':
                await self.handle_chat_message(data)
            elif message_type == 'typing_indicator':
                await self.handle_typing_indicator(data)
            elif message_type == 'mark_read':
                await self.handle_mark_read(data)
            else:
                await self.send(text_data=json.dumps({
                    'type': 'error',
                    'message': 'Unknown message type'
                }))

        except json.JSONDecodeError:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Invalid JSON'
            }))

    async def handle_chat_message(self, data):
        """Handle chat message"""
        content = data.get('content', '').strip()
        if not content:
            return

        message_type = data.get('message_type', 'text')
        attachment_url = data.get('attachment_url') or None
        attachment_name = data.get('attachment_name') or ''  # Default to empty string, not None

        # Save message to database
        message = await self.create_message(
            content=content,
            message_type=message_type,
            attachment_url=attachment_url,
            attachment_name=attachment_name
        )

        if message:
            # Send message to group
            await self.channel_layer.group_send(
                self.conversation_group_name,
                {
                    'type': 'chat_message_handler',
                    'message': await self.message_to_dict(message)
                }
            )

    async def handle_typing_indicator(self, data):
        """Handle typing indicator"""
        is_typing = data.get('is_typing', False)

        # Update typing indicator in database
        await self.update_typing_indicator(is_typing)

        # Broadcast typing indicator to other participants
        await self.channel_layer.group_send(
            self.conversation_group_name,
            {
                'type': 'typing_indicator_handler',
                'user_id': str(self.user.id),
                'user_name': await self.get_user_name(),
                'is_typing': is_typing
            }
        )

    async def handle_mark_read(self, data):
        """Handle marking messages as read"""
        message_ids = data.get('message_ids', [])
        if message_ids:
            await self.mark_messages_read(message_ids)

            # Notify other participants
            await self.channel_layer.group_send(
                self.conversation_group_name,
                {
                    'type': 'messages_read_handler',
                    'message_ids': message_ids,
                    'user_id': str(self.user.id)
                }
            )

    async def chat_message_handler(self, event):
        """Handle chat message event"""
        await self.send(text_data=json.dumps({
            'type': 'chat_message',
            'message': event['message']
        }))

    async def typing_indicator_handler(self, event):
        """Handle typing indicator event"""
        # Don't send typing indicator to the user who is typing
        if event['user_id'] != str(self.user.id):
            await self.send(text_data=json.dumps({
                'type': 'typing_indicator',
                'user_id': event['user_id'],
                'user_name': event['user_name'],
                'is_typing': event['is_typing']
            }))

    async def messages_read_handler(self, event):
        """Handle messages read event"""
        # Don't send read receipt to the user who read the messages
        if event['user_id'] != str(self.user.id):
            await self.send(text_data=json.dumps({
                'type': 'messages_read',
                'message_ids': event['message_ids'],
                'user_id': event['user_id']
            }))

    # Database operations (sync to async)

    @database_sync_to_async
    def get_user(self, user_id):
        """Get user by ID"""
        try:
            return User.objects.get(id=user_id)
        except User.DoesNotExist:
            return None

    @database_sync_to_async
    def verify_participant(self):
        """Verify user is participant in conversation"""
        try:
            conversation = Conversation.objects.get(id=self.conversation_id)
            return self.user in [conversation.doctor, conversation.patient]
        except Conversation.DoesNotExist:
            return False

    @database_sync_to_async
    def create_message(self, content, message_type='text', attachment_url=None, attachment_name=None):
        """Create a new message in the database"""
        try:
            conversation = Conversation.objects.get(id=self.conversation_id)
            message = Message.objects.create(
                conversation=conversation,
                sender=self.user,
                content=content,
                message_type=message_type,
                attachment_url=attachment_url,
                attachment_name=attachment_name
            )
            return message
        except Conversation.DoesNotExist:
            return None

    @database_sync_to_async
    def message_to_dict(self, message):
        """Convert message to dictionary"""
        sender = message.sender
        return {
            'id': str(message.id),
            'conversation_id': str(message.conversation.id),
            'sender': {
                'id': str(sender.id),
                'email': sender.email,
                'full_name': sender.profile.get_full_name() if hasattr(sender, 'profile') else sender.email,
                'avatar': sender.profile.avatar if hasattr(sender, 'profile') and sender.profile.avatar else None
            },
            'content': message.content,
            'message_type': message.message_type,
            'attachment_url': message.attachment_url,
            'attachment_name': message.attachment_name,
            'is_read': message.is_read,
            'created_at': message.created_at.isoformat(),
            'is_edited': message.is_edited
        }

    @database_sync_to_async
    def update_typing_indicator(self, is_typing):
        """Update typing indicator in database"""
        try:
            conversation = Conversation.objects.get(id=self.conversation_id)
            indicator, created = TypingIndicator.objects.get_or_create(
                conversation=conversation,
                user=self.user
            )
            indicator.is_typing = is_typing
            indicator.save()
        except Conversation.DoesNotExist:
            pass

    @database_sync_to_async
    def clear_typing_indicator(self):
        """Clear typing indicator"""
        try:
            TypingIndicator.objects.filter(
                conversation_id=self.conversation_id,
                user=self.user
            ).update(is_typing=False)
        except:
            pass

    @database_sync_to_async
    def get_user_name(self):
        """Get user display name"""
        if hasattr(self.user, 'profile'):
            return self.user.profile.get_full_name() or self.user.email
        return self.user.email

    @database_sync_to_async
    def mark_messages_read(self, message_ids):
        """Mark messages as read"""
        try:
            Message.objects.filter(
                id__in=message_ids,
                conversation_id=self.conversation_id
            ).exclude(
                sender=self.user
            ).update(
                is_read=True,
                read_at=timezone.now()
            )
        except:
            pass
