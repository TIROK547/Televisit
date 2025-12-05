import { useEffect, useRef, useState, useCallback } from 'react';
import type { Message } from '../services/chat';
import logger from '../utils/logger';

interface WebSocketMessage {
  type: string;
  message?: Message;
  user_id?: string;
  user_name?: string;
  is_typing?: boolean;
  message_ids?: string[];
}

interface UseChatWebSocketOptions {
  conversationId: string;
  onMessage?: (message: Message) => void;
  onTyping?: (userId: string, userName: string, isTyping: boolean) => void;
  onMessagesRead?: (messageIds: string[], userId: string) => void;
  onConversationStatusChanged?: (status: string, endedBy?: string, diagnosis?: string) => void;
  onError?: (error: Event) => void;
  onClose?: () => void;
}

const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_BASE_URL || 'ws://localhost:8000';

export const useChatWebSocket = ({
  conversationId,
  onMessage,
  onTyping,
  onMessagesRead,
  onConversationStatusChanged,
  onError,
  onClose,
}: UseChatWebSocketOptions) => {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;

  // Use refs for callbacks to prevent reconnection loops
  const onMessageRef = useRef(onMessage);
  const onTypingRef = useRef(onTyping);
  const onMessagesReadRef = useRef(onMessagesRead);
  const onConversationStatusChangedRef = useRef(onConversationStatusChanged);
  const onErrorRef = useRef(onError);
  const onCloseRef = useRef(onClose);

  // Update refs when callbacks change
  useEffect(() => {
    onMessageRef.current = onMessage;
    onTypingRef.current = onTyping;
    onMessagesReadRef.current = onMessagesRead;
    onConversationStatusChangedRef.current = onConversationStatusChanged;
    onErrorRef.current = onError;
    onCloseRef.current = onClose;
  }, [onMessage, onTyping, onMessagesRead, onConversationStatusChanged, onError, onClose]);

  const connect = useCallback(() => {
    // Don't connect if no conversation ID
    if (!conversationId || conversationId.trim() === '') {
      return;
    }

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      // Use WebSocket subprotocol for secure token passing (not in URL)
      const wsUrl = `${WS_BASE_URL}/ws/chat/${conversationId}/`;
      const ws = new WebSocket(wsUrl, [token]);

      ws.onopen = () => {
        logger.log('WebSocket connected');
        setIsConnected(true);
        setError(null);
        reconnectAttemptsRef.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const data: WebSocketMessage = JSON.parse(event.data);

          switch (data.type) {
            case 'connection_established':
              logger.log('Chat connection established');
              break;

            case 'chat_message':
              if (data.message && onMessageRef.current) {
                onMessageRef.current(data.message);
              }
              break;

            case 'typing_indicator':
              if (data.user_id && data.user_name !== undefined && data.is_typing !== undefined && onTypingRef.current) {
                onTypingRef.current(data.user_id, data.user_name, data.is_typing);
              }
              break;

            case 'messages_read':
              if (data.message_ids && data.user_id && onMessagesReadRef.current) {
                onMessagesReadRef.current(data.message_ids, data.user_id);
              }
              break;

            case 'conversation_status_changed':
              if (data.status && onConversationStatusChangedRef.current) {
                onConversationStatusChangedRef.current(
                  data.status,
                  data.ended_by,
                  data.diagnosis
                );
              }
              break;

            case 'error':
              logger.error('WebSocket error:', data);
              break;

            default:
              logger.log('Unknown message type:', data.type);
          }
        } catch (err) {
          logger.error('Error parsing WebSocket message:', err);
        }
      };

      ws.onerror = (event) => {
        logger.error('WebSocket error:', event);
        setError('WebSocket connection error');
        if (onErrorRef.current) {
          onErrorRef.current(event);
        }
      };

      ws.onclose = (event) => {
        logger.log('WebSocket closed:', event.code, event.reason);
        setIsConnected(false);

        if (onCloseRef.current) {
          onCloseRef.current();
        }

        // Attempt to reconnect if not closed intentionally
        if (event.code !== 1000 && reconnectAttemptsRef.current < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
          logger.log(`Reconnecting in ${delay}ms... (attempt ${reconnectAttemptsRef.current + 1})`);

          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttemptsRef.current += 1;
            connect();
          }, delay);
        }
      };

      wsRef.current = ws;
    } catch (err) {
      logger.error('Error creating WebSocket:', err);
      setError('Failed to create WebSocket connection');
    }
  }, [conversationId]); // Only conversationId in deps - callbacks use refs

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    if (wsRef.current) {
      wsRef.current.close(1000, 'Client disconnect');
      wsRef.current = null;
    }

    setIsConnected(false);
  }, []);

  const sendMessage = useCallback((
    content: string,
    messageType: string = 'text',
    attachmentUrl?: string,
    attachmentName?: string
  ) => {
    logger.log('Attempting to send message:', { content, messageType, readyState: wsRef.current?.readyState });

    if (!wsRef.current) {
      logger.error('WebSocket ref is null');
      setError('WebSocket not initialized');
      return false;
    }

    if (wsRef.current.readyState !== WebSocket.OPEN) {
      logger.error('WebSocket is not open. State:', wsRef.current.readyState);
      setError('WebSocket is not connected');
      return false;
    }

    try {
      const payload = JSON.stringify({
        type: 'chat_message',
        content,
        message_type: messageType,
        attachment_url: attachmentUrl,
        attachment_name: attachmentName,
      });
      logger.log('Sending message payload:', payload);
      wsRef.current.send(payload);
      logger.log('Message sent successfully');
      return true;
    } catch (err) {
      logger.error('Error sending message:', err);
      setError('Failed to send message');
      return false;
    }
  }, []);

  const sendTypingIndicator = useCallback((isTyping: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'typing_indicator',
          is_typing: isTyping,
        })
      );
    }
  }, []);

  const markMessagesAsRead = useCallback((messageIds: string[]) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'mark_read',
          message_ids: messageIds,
        })
      );
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    isConnected,
    error,
    sendMessage,
    sendTypingIndicator,
    markMessagesAsRead,
    reconnect: connect,
    disconnect,
  };
};

export default useChatWebSocket;
