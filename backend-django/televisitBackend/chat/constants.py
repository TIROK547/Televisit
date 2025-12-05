"""
Chat-related constants for backend
"""
from enum import Enum


class MessageType(str, Enum):
    """Message types supported in chat"""
    TEXT = 'text'
    IMAGE = 'image'
    VIDEO = 'video'
    AUDIO = 'audio'
    DOCUMENT = 'document'
    SYSTEM = 'system'


class ConversationStatus(str, Enum):
    """Conversation status values"""
    LOCKED = 'locked'
    ACTIVE = 'active'
    ENDED = 'ended'
    ARCHIVED = 'archived'


class WebSocketCloseCode(int, Enum):
    """WebSocket close codes"""
    NORMAL_CLOSURE = 1000
    AUTHENTICATION_FAILED = 4001
    NOT_PARTICIPANT = 4003
    SERVER_ERROR = 4500


class WebSocketMessageType(str, Enum):
    """WebSocket message types"""
    CHAT_MESSAGE = 'chat_message'
    TYPING_INDICATOR = 'typing_indicator'
    MARK_READ = 'mark_read'
    CONNECTION_ESTABLISHED = 'connection_established'
    ERROR = 'error'
    MESSAGES_READ = 'messages_read'


# Timing constants (in seconds)
TYPING_INDICATOR_TTL = 10  # seconds
MESSAGE_BATCH_SIZE = 50
MAX_MESSAGE_LENGTH = 5000  # characters
MAX_DIAGNOSIS_LENGTH = 2000  # characters

# File upload constraints (in bytes)
MAX_FILE_SIZES = {
    'image': 5 * 1024 * 1024,  # 5MB
    'video': 50 * 1024 * 1024,  # 50MB
    'audio': 10 * 1024 * 1024,  # 10MB
    'document': 10 * 1024 * 1024,  # 10MB
}

# Pagination
DEFAULT_PAGE_SIZE = 50
MAX_PAGE_SIZE = 100

# Rate limiting (requests per minute)
RATE_LIMITS = {
    'messages': 60,  # messages per minute
    'file_upload': 10,  # uploads per hour
    'typing_indicator': 10,  # per minute
}
