import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken
from .models import Conversation, Message, TypingIndicator
from users.models import User
from .logging_utils import log_websocket_event, log_message_event, log_error
from .websocket_throttle import (
    ws_connection_limiter,
    ws_message_limiter,
    ws_typing_limiter,
    ws_read_receipt_limiter
)


class ChatConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer for real-time chat"""

    async def connect(self):
        """Handle WebSocket connection"""
        self.conversation_id = self.scope['url_route']['kwargs']['conversation_id']
        self.conversation_group_name = f'chat_{self.conversation_id}'
        self.user = None

        # Authenticate user via JWT token
        # Priority: cookies > query string > subprotocol
        token = None

        # Method 1: HttpOnly cookie (most secure, preferred)
        cookies = dict(self.scope.get('cookies', {}))
        token = cookies.get('access_token')

        # Method 2: Query string (fallback for compatibility)
        if not token:
            query_string = self.scope.get('query_string', b'').decode('utf-8')
            if query_string.startswith('token='):
                token = query_string.split('token=')[1].split('&')[0]  # Handle multiple params

        # Method 3: WebSocket subprotocol (legacy)
        if not token:
            subprotocols = self.scope.get('subprotocols', [])
            if subprotocols:
                if len(subprotocols) >= 2 and subprotocols[0].lower() in ['bearer', 'authorization']:
                    token = subprotocols[1]
                elif len(subprotocols) == 1:
                    token = subprotocols[0]

        if not token:
            print("WebSocket: No token provided")
            await self.close(code=4001)  # No token provided
            return

        print(f"WebSocket: Token received from cookies (length: {len(token)})")

        try:
            # Validate JWT token
            access_token = AccessToken(token)
            user_id = access_token['user_id']
            self.user = await self.get_user(user_id)

            if not self.user:
                print(f"WebSocket: User not found for ID {user_id}")
                await self.close(code=4001)
                return

            print(f"WebSocket: User authenticated: {self.user.email}")

            # Check connection rate limit
            # Temporarily disabled to fix WebSocket hanging issues
            # is_allowed = await self.check_connection_rate_limit()
            # if not is_allowed:
            #     await self.close(code=4029)  # Too Many Requests
            #     return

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

            # Accept connection (don't specify subprotocol - browsers handle this automatically)
            await self.accept()
            print("WebSocket: Connection accepted")

            # Log successful connection
            await self.log_ws_connection()
            print("WebSocket: Connection logged")

            # Send connection confirmation
            try:
                await self.send(text_data=json.dumps({
                    'type': 'connection_established',
                    'message': 'Connected to chat'
                }))
                print("WebSocket: Connection confirmation sent")
            except Exception as e:
                print(f"WebSocket: Error sending confirmation: {type(e).__name__} - {str(e)}")
                raise

        except (TokenError, InvalidToken, KeyError) as e:
            print(f"WebSocket: Token validation failed: {type(e).__name__} - {str(e)}")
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
        # Check if conversation allows sending messages
        can_send = await self.can_send_message_check()
        if not can_send:
            await self.send(text_data=json.dumps({
                'type': 'error',
                'message': 'Cannot send messages to this conversation',
                'error_code': 'CONVERSATION_LOCKED_OR_ENDED'
            }))
            return

        # Check message rate limit
        # Temporarily disabled to fix WebSocket hanging issues
        # is_allowed = await self.check_message_rate_limit()
        # if not is_allowed:
        #     await self.send(text_data=json.dumps({
        #         'type': 'error',
        #         'message': 'Rate limit exceeded. Please slow down.',
        #         'error_code': 'RATE_LIMIT_EXCEEDED'
        #     }))
        #     return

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
        # Check typing indicator rate limit
        # Temporarily disabled to fix WebSocket hanging issues
        # is_allowed = await self.check_typing_rate_limit()
        # if not is_allowed:
        #     # Silently ignore - no need to notify user for typing indicators
        #     return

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
        # Check read receipt rate limit
        # Temporarily disabled to fix WebSocket hanging issues
        # is_allowed = await self.check_read_receipt_rate_limit()
        # if not is_allowed:
        #     # Silently ignore - no need to notify user for read receipts
        #     return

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

    async def conversation_status_changed(self, event):
        """Handle conversation status change (e.g., chat ended)"""
        await self.send(text_data=json.dumps({
            'type': 'conversation_status_changed',
            'conversation_id': event['conversation_id'],
            'status': event['status'],
            'ended_by': event.get('ended_by'),
            'diagnosis': event.get('diagnosis')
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
    def can_send_message_check(self):
        """Check if user can send messages to this conversation"""
        try:
            conversation = Conversation.objects.get(id=self.conversation_id)
            return conversation.can_send_message(self.user)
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
        except Exception as e:
            log_error(
                'chat_consumer',
                'clear_typing_indicator',
                str(e),
                conversation_id=str(self.conversation_id),
                user_id=str(self.user.id) if self.user else None
            )

    @database_sync_to_async
    def get_user_name(self):
        """Get user display name"""
        if hasattr(self.user, 'profile'):
            return self.user.profile.get_full_name() or self.user.email
        return self.user.email

    @database_sync_to_async
    def log_ws_connection(self):
        """Log WebSocket connection"""
        log_websocket_event(
            'ws_connected',
            self.channel_name,
            str(self.user.id) if self.user else None,
            conversation_id=str(self.conversation_id)
        )

    @database_sync_to_async
    def log_messages_read(self, message_ids, count):
        """Log message read event"""
        log_message_event(
            'messages_read',
            message_ids[0] if message_ids else '',
            str(self.conversation_id),
            str(self.user.id),
            count=count,
            message_ids=message_ids
        )

    @database_sync_to_async
    def log_error(self, operation, error_msg, **extra):
        """Log error event"""
        log_error(
            'chat_consumer',
            operation,
            error_msg,
            conversation_id=str(self.conversation_id),
            user_id=str(self.user.id) if self.user else None,
            **extra
        )

    @database_sync_to_async
    def mark_messages_read(self, message_ids):
        """Mark messages as read"""
        try:
            updated_count = Message.objects.filter(
                id__in=message_ids,
                conversation_id=self.conversation_id
            ).exclude(
                sender=self.user
            ).update(
                is_read=True,
                read_at=timezone.now()
            )

            # Log the read receipts
            if updated_count > 0:
                log_message_event(
                    'messages_read',
                    message_ids[0] if message_ids else '',
                    str(self.conversation_id),
                    str(self.user.id),
                    count=updated_count,
                    message_ids=message_ids
                )
        except Message.DoesNotExist:
            pass  # No messages to mark
        except Exception as e:
            log_error(
                'chat_consumer',
                'mark_messages_read',
                str(e),
                conversation_id=str(self.conversation_id),
                user_id=str(self.user.id) if self.user else None,
                message_ids=message_ids
            )

    # Rate limiting helper methods

    @database_sync_to_async
    def check_connection_rate_limit(self) -> bool:
        """Check if connection rate limit is exceeded"""
        return ws_connection_limiter.allow_request(str(self.user.id))

    @database_sync_to_async
    def check_message_rate_limit(self) -> bool:
        """Check if message rate limit is exceeded"""
        return ws_message_limiter.allow_request(str(self.user.id))

    @database_sync_to_async
    def check_typing_rate_limit(self) -> bool:
        """Check if typing indicator rate limit is exceeded"""
        return ws_typing_limiter.allow_request(str(self.user.id))

    @database_sync_to_async
    def check_read_receipt_rate_limit(self) -> bool:
        """Check if read receipt rate limit is exceeded"""
        return ws_read_receipt_limiter.allow_request(str(self.user.id))
