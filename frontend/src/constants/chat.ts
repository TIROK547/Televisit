/**
 * Chat-related constants for frontend
 */

// Message Types
export const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
  DOCUMENT: 'document',
  SYSTEM: 'system',
} as const;

export type MessageType = typeof MESSAGE_TYPES[keyof typeof MESSAGE_TYPES];

// Conversation Status
export const CONVERSATION_STATUS = {
  LOCKED: 'locked',
  ACTIVE: 'active',
  ENDED: 'ended',
  ARCHIVED: 'archived',
} as const;

export type ConversationStatus = typeof CONVERSATION_STATUS[keyof typeof CONVERSATION_STATUS];

// WebSocket Message Types
export const WEBSOCKET_TYPES = {
  CHAT_MESSAGE: 'chat_message',
  TYPING_INDICATOR: 'typing_indicator',
  MARK_READ: 'mark_read',
  CONNECTION_ESTABLISHED: 'connection_established',
  ERROR: 'error',
  MESSAGES_READ: 'messages_read',
} as const;

// Chat Timings (in milliseconds)
export const CHAT_TIMINGS = {
  TYPING_TIMEOUT: 2000,  // 2 seconds
  UNLOCK_CHECK_INTERVAL: 30000,  // 30 seconds
  MAX_RECONNECT_ATTEMPTS: 5,
  RECONNECT_BASE_DELAY: 1000,  // 1 second
  RECONNECT_MAX_DELAY: 30000,  // 30 seconds
  MESSAGE_SCROLL_DELAY: 100,  // Delay before scrolling to bottom
} as const;

// File Upload Constraints
export const FILE_UPLOAD = {
  MAX_SIZE_IMAGE: 5 * 1024 * 1024,  // 5MB
  MAX_SIZE_VIDEO: 50 * 1024 * 1024,  // 50MB
  MAX_SIZE_AUDIO: 10 * 1024 * 1024,  // 10MB
  MAX_SIZE_DOCUMENT: 10 * 1024 * 1024,  // 10MB

  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  ALLOWED_VIDEO_TYPES: ['video/mp4', 'video/webm', 'video/quicktime'],
  ALLOWED_AUDIO_TYPES: ['audio/webm', 'audio/mp3', 'audio/wav', 'audio/mpeg'],
  ALLOWED_DOCUMENT_TYPES: ['application/pdf', 'text/plain', 'application/msword'],
} as const;

// WebSocket Codes
export const WEBSOCKET_CODES = {
  NORMAL_CLOSURE: 1000,
  GOING_AWAY: 1001,
  PROTOCOL_ERROR: 1002,
  UNSUPPORTED_DATA: 1003,
  NO_STATUS_RECEIVED: 1005,
  ABNORMAL_CLOSURE: 1006,
  INVALID_FRAME_PAYLOAD: 1007,
  POLICY_VIOLATION: 1008,
  MESSAGE_TOO_BIG: 1009,
  MANDATORY_EXTENSION: 1010,
  INTERNAL_ERROR: 1011,
  SERVICE_RESTART: 1012,
  TRY_AGAIN_LATER: 1013,
  BAD_GATEWAY: 1014,
  TLS_HANDSHAKE: 1015,

  // Custom codes (4000-4999)
  AUTHENTICATION_FAILED: 4001,
  NOT_PARTICIPANT: 4003,
  SERVER_ERROR: 4500,
} as const;

// Toast Durations
export const TOAST_DURATIONS = {
  SUCCESS: 3000,
  ERROR: 5000,
  INFO: 4000,
  LOADING: 0,  // Indefinite
} as const;

// UI Constants
export const UI_CONSTANTS = {
  MOBILE_BREAKPOINT: 768,  // pixels
  SIDEBAR_WIDTH: 320,  // pixels
  MESSAGE_MAX_LENGTH: 5000,  // characters
  DIAGNOSIS_MAX_LENGTH: 2000,  // characters
} as const;
