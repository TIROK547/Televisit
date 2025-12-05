"""
Custom throttling classes for chat API rate limiting
"""
from rest_framework.throttling import UserRateThrottle, AnonRateThrottle


class MessageRateThrottle(UserRateThrottle):
    """
    Rate limit for sending messages
    Limit: 60 messages per minute per user
    """
    scope = 'messages'
    rate = '60/min'


class FileUploadRateThrottle(UserRateThrottle):
    """
    Rate limit for file uploads
    Limit: 10 uploads per hour per user
    """
    scope = 'file_upload'
    rate = '10/hour'


class ConversationReadRateThrottle(UserRateThrottle):
    """
    Rate limit for reading conversations/messages
    Limit: 100 requests per minute per user
    """
    scope = 'conversation_read'
    rate = '100/min'


class BurstRateThrottle(UserRateThrottle):
    """
    Burst rate limit to prevent rapid-fire requests
    Limit: 10 requests per second
    """
    scope = 'burst'
    rate = '10/sec'


class AnonymousRateThrottle(AnonRateThrottle):
    """
    Rate limit for unauthenticated users
    Limit: 20 requests per hour
    """
    rate = '20/hour'
