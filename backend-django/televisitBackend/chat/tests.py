"""
Comprehensive tests for chat functionality
"""
from django.test import TestCase, TransactionTestCase
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase, APIClient
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from channels.testing import WebsocketCommunicator
from channels.layers import get_channel_layer
from channels.db import database_sync_to_async
from datetime import timedelta
import json

from .models import Conversation, Message, TypingIndicator
from .consumers import ChatConsumer
from appointments.models import Appointment

User = get_user_model()


class ConversationModelTests(TestCase):
    """Test Conversation model"""

    def setUp(self):
        """Set up test users and conversation"""
        self.doctor = User.objects.create_user(
            email='doctor@test.com',
            password='testpass123',
            role='doctor'
        )
        self.patient = User.objects.create_user(
            email='patient@test.com',
            password='testpass123',
            role='patient'
        )
        self.conversation = Conversation.objects.create(
            doctor=self.doctor,
            patient=self.patient,
            status='active'
        )

    def test_conversation_creation(self):
        """Test conversation is created with correct defaults"""
        self.assertEqual(self.conversation.doctor, self.doctor)
        self.assertEqual(self.conversation.patient, self.patient)
        self.assertEqual(self.conversation.status, 'active')
        self.assertIsNone(self.conversation.chat_ended_at)
        self.assertIsNone(self.conversation.diagnosis)

    def test_conversation_str(self):
        """Test conversation string representation"""
        expected = f"Chat: doctor@test.com ↔ patient@test.com"
        self.assertEqual(str(self.conversation), expected)

    def test_get_unread_count(self):
        """Test getting unread message count"""
        # Create messages
        Message.objects.create(
            conversation=self.conversation,
            sender=self.doctor,
            content='Test message 1',
            is_read=False
        )
        Message.objects.create(
            conversation=self.conversation,
            sender=self.doctor,
            content='Test message 2',
            is_read=False
        )
        Message.objects.create(
            conversation=self.conversation,
            sender=self.patient,
            content='Test message 3',
            is_read=False
        )

        # Patient should have 2 unread messages (from doctor)
        self.assertEqual(self.conversation.get_unread_count(self.patient), 2)

        # Doctor should have 1 unread message (from patient)
        self.assertEqual(self.conversation.get_unread_count(self.doctor), 1)

    def test_get_other_participant(self):
        """Test getting the other participant"""
        self.assertEqual(
            self.conversation.get_other_participant(self.doctor),
            self.patient
        )
        self.assertEqual(
            self.conversation.get_other_participant(self.patient),
            self.doctor
        )

    def test_end_chat_requires_diagnosis(self):
        """Test that ending chat requires a diagnosis"""
        with self.assertRaises(ValueError) as context:
            self.conversation.end_chat(self.doctor, '')

        self.assertIn('Diagnosis is required', str(context.exception))

    def test_end_chat_success(self):
        """Test successfully ending a chat"""
        diagnosis = "Patient has flu symptoms"
        self.conversation.end_chat(self.doctor, diagnosis)

        self.assertEqual(self.conversation.status, 'ended')
        self.assertEqual(self.conversation.diagnosis, diagnosis)
        self.assertEqual(self.conversation.ended_by, self.doctor)
        self.assertIsNotNone(self.conversation.chat_ended_at)
        self.assertIsNotNone(self.conversation.diagnosis_completed_at)


class MessageModelTests(TestCase):
    """Test Message model"""

    def setUp(self):
        """Set up test data"""
        self.doctor = User.objects.create_user(
            email='doctor@test.com',
            password='testpass123',
            role='doctor'
        )
        self.patient = User.objects.create_user(
            email='patient@test.com',
            password='testpass123',
            role='patient'
        )
        self.conversation = Conversation.objects.create(
            doctor=self.doctor,
            patient=self.patient
        )

    def test_message_creation(self):
        """Test message is created correctly"""
        message = Message.objects.create(
            conversation=self.conversation,
            sender=self.doctor,
            content='Test message'
        )

        self.assertEqual(message.conversation, self.conversation)
        self.assertEqual(message.sender, self.doctor)
        self.assertEqual(message.content, 'Test message')
        self.assertEqual(message.message_type, 'text')
        self.assertFalse(message.is_read)
        self.assertFalse(message.is_edited)
        self.assertFalse(message.is_deleted)

    def test_message_updates_conversation_timestamp(self):
        """Test that creating a message updates conversation's last_message_at"""
        self.assertIsNone(self.conversation.last_message_at)

        message = Message.objects.create(
            conversation=self.conversation,
            sender=self.doctor,
            content='Test'
        )

        self.conversation.refresh_from_db()
        self.assertIsNotNone(self.conversation.last_message_at)
        self.assertEqual(
            self.conversation.last_message_at.replace(microsecond=0),
            message.created_at.replace(microsecond=0)
        )

    def test_mark_as_read(self):
        """Test marking message as read"""
        message = Message.objects.create(
            conversation=self.conversation,
            sender=self.doctor,
            content='Test'
        )

        self.assertFalse(message.is_read)
        self.assertIsNone(message.read_at)

        message.mark_as_read()

        self.assertTrue(message.is_read)
        self.assertIsNotNone(message.read_at)


class ChatAPITests(APITestCase):
    """Test Chat API endpoints"""

    def setUp(self):
        """Set up test client and users"""
        self.client = APIClient()

        self.doctor = User.objects.create_user(
            email='doctor@test.com',
            password='testpass123',
            role='doctor'
        )
        self.patient = User.objects.create_user(
            email='patient@test.com',
            password='testpass123',
            role='patient'
        )

        # Get JWT token for authentication
        refresh = RefreshToken.for_user(self.doctor)
        self.doctor_token = str(refresh.access_token)

        refresh = RefreshToken.for_user(self.patient)
        self.patient_token = str(refresh.access_token)

        self.conversation = Conversation.objects.create(
            doctor=self.doctor,
            patient=self.patient,
            status='active'
        )

    def test_list_conversations_authenticated(self):
        """Test listing conversations for authenticated user"""
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.doctor_token}')
        response = self.client.get('/api/chat/conversations/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_list_conversations_unauthenticated(self):
        """Test that unauthenticated users cannot list conversations"""
        response = self.client.get('/api/chat/conversations/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_get_messages_with_pagination(self):
        """Test getting messages with pagination"""
        # Create multiple messages
        for i in range(60):
            Message.objects.create(
                conversation=self.conversation,
                sender=self.doctor if i % 2 == 0 else self.patient,
                content=f'Test message {i}'
            )

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.doctor_token}')
        response = self.client.get(
            f'/api/chat/messages/?conversation_id={self.conversation.id}&limit=50'
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('results', response.data)
        self.assertIn('has_more', response.data)
        self.assertIn('next_cursor', response.data)
        self.assertEqual(len(response.data['results']), 50)
        self.assertTrue(response.data['has_more'])

    def test_send_message(self):
        """Test sending a message"""
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.doctor_token}')

        data = {
            'conversation': str(self.conversation.id),
            'content': 'Hello patient!',
            'message_type': 'text'
        }

        response = self.client.post('/api/chat/messages/', data)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['content'], 'Hello patient!')
        self.assertEqual(Message.objects.count(), 1)

    def test_send_message_to_unauthorized_conversation(self):
        """Test that users cannot send messages to conversations they're not part of"""
        other_user = User.objects.create_user(
            email='other@test.com',
            password='testpass123',
            role='patient'
        )
        refresh = RefreshToken.for_user(other_user)
        other_token = str(refresh.access_token)

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {other_token}')

        data = {
            'conversation': str(self.conversation.id),
            'content': 'Unauthorized message',
        }

        response = self.client.post('/api/chat/messages/', data)
        self.assertEqual(response.status.HTTP_403_FORBIDDEN)

    def test_end_chat(self):
        """Test ending a chat with diagnosis"""
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.doctor_token}')

        data = {'diagnosis': 'Patient has a common cold'}
        response = self.client.post(
            f'/api/chat/conversations/{self.conversation.id}/end_chat/',
            data
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.conversation.refresh_from_db()
        self.assertEqual(self.conversation.status, 'ended')
        self.assertEqual(self.conversation.diagnosis, 'Patient has a common cold')


class ChatConsumerTests(TransactionTestCase):
    """Test WebSocket consumer"""

    async def test_connect_with_valid_token(self):
        """Test connecting to WebSocket with valid token"""
        # Create user and conversation
        doctor = await database_sync_to_async(User.objects.create_user)(
            email='doctor@test.com',
            password='testpass123',
            role='doctor'
        )
        patient = await database_sync_to_async(User.objects.create_user)(
            email='patient@test.com',
            password='testpass123',
            role='patient'
        )
        conversation = await database_sync_to_async(Conversation.objects.create)(
            doctor=doctor,
            patient=patient,
            status='active'
        )

        # Get JWT token
        refresh = RefreshToken.for_user(doctor)
        token = str(refresh.access_token)

        # Create communicator with token in subprotocol
        communicator = WebsocketCommunicator(
            ChatConsumer.as_asgi(),
            f"/ws/chat/{conversation.id}/",
            subprotocols=[token]
        )

        connected, _ = await communicator.connect()
        self.assertTrue(connected)

        # Should receive connection_established message
        response = await communicator.receive_json_from()
        self.assertEqual(response['type'], 'connection_established')

        await communicator.disconnect()

    async def test_connect_with_invalid_token(self):
        """Test connecting with invalid token is rejected"""
        # Create conversation
        doctor = await database_sync_to_async(User.objects.create_user)(
            email='doctor@test.com',
            password='testpass123',
            role='doctor'
        )
        patient = await database_sync_to_async(User.objects.create_user)(
            email='patient@test.com',
            password='testpass123',
            role='patient'
        )
        conversation = await database_sync_to_async(Conversation.objects.create)(
            doctor=doctor,
            patient=patient
        )

        # Use invalid token
        communicator = WebsocketCommunicator(
            ChatConsumer.as_asgi(),
            f"/ws/chat/{conversation.id}/",
            subprotocols=['invalid_token']
        )

        connected, code = await communicator.connect()
        self.assertFalse(connected)
        self.assertEqual(code, 4001)  # Authentication failed


class TypingIndicatorTests(TestCase):
    """Test TypingIndicator model"""

    def setUp(self):
        """Set up test data"""
        self.doctor = User.objects.create_user(
            email='doctor@test.com',
            password='testpass123',
            role='doctor'
        )
        self.patient = User.objects.create_user(
            email='patient@test.com',
            password='testpass123',
            role='patient'
        )
        self.conversation = Conversation.objects.create(
            doctor=self.doctor,
            patient=self.patient
        )

    def test_typing_indicator_creation(self):
        """Test creating typing indicator"""
        indicator = TypingIndicator.objects.create(
            conversation=self.conversation,
            user=self.doctor,
            is_typing=True
        )

        self.assertEqual(indicator.conversation, self.conversation)
        self.assertEqual(indicator.user, self.doctor)
        self.assertTrue(indicator.is_typing)

    def test_typing_indicator_unique_constraint(self):
        """Test that typing indicator is unique per user per conversation"""
        TypingIndicator.objects.create(
            conversation=self.conversation,
            user=self.doctor,
            is_typing=True
        )

        # Creating another should update the existing one, not create a new one
        indicator, created = TypingIndicator.objects.get_or_create(
            conversation=self.conversation,
            user=self.doctor
        )

        self.assertFalse(created)
        self.assertEqual(TypingIndicator.objects.filter(
            conversation=self.conversation,
            user=self.doctor
        ).count(), 1)
