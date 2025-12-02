import { useEffect, useRef, useState, useCallback } from 'react';
import type { Message } from '../services/chat';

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
  onError?: (error: Event) => void;
  onClose?: () => void;
}

const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_BASE_URL || 'ws://localhost:8000';

export const useChatWebSocket = ({
  conversationId,
  onMessage,
  onTyping,
  onMessagesRead,
  onError,
  onClose,
}: UseChatWebSocketOptions) => {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;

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

      const wsUrl = `${WS_BASE_URL}/ws/chat/${conversationId}/?token=${token}`;
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        setError(null);
        reconnectAttemptsRef.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const data: WebSocketMessage = JSON.parse(event.data);

          switch (data.type) {
            case 'connection_established':
              console.log('Chat connection established');
              break;

            case 'chat_message':
              if (data.message && onMessage) {
                onMessage(data.message);
              }
              break;

            case 'typing_indicator':
              if (data.user_id && data.user_name !== undefined && data.is_typing !== undefined && onTyping) {
                onTyping(data.user_id, data.user_name, data.is_typing);
              }
              break;

            case 'messages_read':
              if (data.message_ids && data.user_id && onMessagesRead) {
                onMessagesRead(data.message_ids, data.user_id);
              }
              break;

            case 'error':
              console.error('WebSocket error:', data);
              break;

            default:
              console.log('Unknown message type:', data.type);
          }
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      ws.onerror = (event) => {
        console.error('WebSocket error:', event);
        setError('WebSocket connection error');
        if (onError) {
          onError(event);
        }
      };

      ws.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason);
        setIsConnected(false);

        if (onClose) {
          onClose();
        }

        // Attempt to reconnect if not closed intentionally
        if (event.code !== 1000 && reconnectAttemptsRef.current < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
          console.log(`Reconnecting in ${delay}ms... (attempt ${reconnectAttemptsRef.current + 1})`);

          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttemptsRef.current += 1;
            connect();
          }, delay);
        }
      };

      wsRef.current = ws;
    } catch (err) {
      console.error('Error creating WebSocket:', err);
      setError('Failed to create WebSocket connection');
    }
  }, [conversationId, onMessage, onTyping, onMessagesRead, onError, onClose]);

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

  const sendMessage = useCallback((content: string, messageType: string = 'text') => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'chat_message',
          content,
          message_type: messageType,
        })
      );
    } else {
      console.error('WebSocket is not connected');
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
