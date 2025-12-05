"""
Structured logging utilities for chat application
"""
import logging
import json
from datetime import datetime
from typing import Any, Dict, Optional


class StructuredLogger:
    """
    Structured logger that outputs JSON-formatted logs with metadata
    """

    def __init__(self, name: str):
        self.logger = logging.getLogger(name)

    def _log(self, level: str, event: str, **kwargs: Any) -> None:
        """
        Log structured event with metadata

        Args:
            level: Log level (INFO, WARNING, ERROR, DEBUG)
            event: Event name/description
            **kwargs: Additional metadata fields
        """
        log_data = {
            'timestamp': datetime.utcnow().isoformat(),
            'event': event,
            'level': level,
            **kwargs
        }

        log_method = getattr(self.logger, level.lower())
        log_method(json.dumps(log_data))

    def info(self, event: str, **kwargs: Any) -> None:
        """Log info level event"""
        self._log('INFO', event, **kwargs)

    def warning(self, event: str, **kwargs: Any) -> None:
        """Log warning level event"""
        self._log('WARNING', event, **kwargs)

    def error(self, event: str, **kwargs: Any) -> None:
        """Log error level event"""
        self._log('ERROR', event, **kwargs)

    def debug(self, event: str, **kwargs: Any) -> None:
        """Log debug level event"""
        self._log('DEBUG', event, **kwargs)


# Pre-configured loggers for different components
chat_logger = StructuredLogger('chat')
consumer_logger = StructuredLogger('chat.consumer')
views_logger = StructuredLogger('chat.views')


def log_message_event(event_type: str, message_id: str, conversation_id: str,
                      user_id: str, **extra: Any) -> None:
    """
    Log a message-related event

    Args:
        event_type: Type of event (e.g., 'message_sent', 'message_read')
        message_id: Message UUID
        conversation_id: Conversation UUID
        user_id: User UUID
        **extra: Additional context
    """
    chat_logger.info(event_type, extra={
        'message_id': str(message_id),
        'conversation_id': str(conversation_id),
        'user_id': str(user_id),
        **extra
    })


def log_conversation_event(event_type: str, conversation_id: str, user_id: str,
                           **extra: Any) -> None:
    """
    Log a conversation-related event

    Args:
        event_type: Type of event (e.g., 'conversation_created', 'chat_ended')
        conversation_id: Conversation UUID
        user_id: User UUID
        **extra: Additional context
    """
    chat_logger.info(event_type, extra={
        'conversation_id': str(conversation_id),
        'user_id': str(user_id),
        **extra
    })


def log_websocket_event(event_type: str, connection_id: str, user_id: Optional[str] = None,
                        **extra: Any) -> None:
    """
    Log a WebSocket-related event

    Args:
        event_type: Type of event (e.g., 'ws_connected', 'ws_disconnected')
        connection_id: WebSocket connection identifier
        user_id: User UUID (if authenticated)
        **extra: Additional context
    """
    consumer_logger.info(event_type, extra={
        'connection_id': connection_id,
        'user_id': str(user_id) if user_id else None,
        **extra
    })


def log_file_upload(user_id: str, file_type: str, file_size: int,
                    success: bool, **extra: Any) -> None:
    """
    Log a file upload event

    Args:
        user_id: User UUID
        file_type: Type of file (image, video, etc.)
        file_size: Size in bytes
        success: Whether upload succeeded
        **extra: Additional context
    """
    event = 'file_upload_success' if success else 'file_upload_failed'
    views_logger.info(event, extra={
        'user_id': str(user_id),
        'file_type': file_type,
        'file_size_bytes': file_size,
        **extra
    })


def log_error(component: str, error_type: str, error_message: str,
              **extra: Any) -> None:
    """
    Log an error event

    Args:
        component: Component where error occurred
        error_type: Type/class of error
        error_message: Error message
        **extra: Additional context
    """
    chat_logger.error('error_occurred', extra={
        'component': component,
        'error_type': error_type,
        'error_message': error_message,
        **extra
    })
