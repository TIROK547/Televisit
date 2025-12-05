import api from './api';

export interface User {
  id: string;
  email: string;
  role: 'doctor' | 'patient';
  full_name: string;
  avatar: string | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender: User;
  content: string;
  message_type: 'text' | 'image' | 'video' | 'audio' | 'document' | 'system';
  attachment_url?: string | null;
  attachment_name?: string;
  is_read: boolean;
  read_at?: string | null;
  is_edited: boolean;
  edited_at?: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  doctor: User;
  patient: User;
  other_participant: User;
  appointment?: string | null;
  status: 'locked' | 'active' | 'ended' | 'archived';
  is_active: boolean;
  chat_started_at?: string | null;
  chat_ended_at?: string | null;
  ended_by?: User | null;
  diagnosis?: string;
  diagnosis_completed_at?: string | null;
  unread_count: number;
  last_message: Message | null;
  created_at: string;
  updated_at: string;
  last_message_at: string | null;
}

export interface CreateMessagePayload {
  conversation: string;
  content: string;
  message_type?: 'text' | 'image' | 'video' | 'audio' | 'document';
  attachment_url?: string;
  attachment_name?: string;
}

export interface UploadFileResponse {
  url: string;
  filename: string;
  size: number;
  type: string;
}

export interface GetOrCreateConversationPayload {
  other_user_id: string;
}

export const chatAPI = {
  // Conversations
  getConversations: async (): Promise<Conversation[]> => {
    const response = await api.get('/chat/conversations/');
    return response.data;
  },

  getConversation: async (conversationId: string): Promise<Conversation> => {
    const response = await api.get(`/chat/conversations/${conversationId}/`);
    return response.data;
  },

  getOrCreateConversation: async (
    payload: GetOrCreateConversationPayload
  ): Promise<{ conversation: Conversation; created: boolean }> => {
    const response = await api.post('/chat/conversations/get_or_create/', payload);
    return response.data;
  },

  markConversationAsRead: async (conversationId: string): Promise<void> => {
    await api.post(`/chat/conversations/${conversationId}/mark_as_read/`);
  },

  endChat: async (conversationId: string, diagnosis: string): Promise<Conversation> => {
    const response = await api.post(`/chat/conversations/${conversationId}/end_chat/`, {
      diagnosis,
    });
    return response.data.conversation;
  },

  checkUnlock: async (conversationId: string): Promise<Conversation> => {
    const response = await api.post(`/chat/conversations/${conversationId}/check_unlock/`);
    return response.data;
  },

  // Messages
  getMessages: async (
    conversationId: string,
    options?: { cursor?: string | null; limit?: number }
  ): Promise<{ results: Message[]; next_cursor: string | null; has_more: boolean; count: number }> => {
    const params: any = { conversation_id: conversationId };

    if (options?.limit) {
      params.limit = options.limit;
    }

    if (options?.cursor) {
      params.cursor = options.cursor;
    }

    const response = await api.get('/chat/messages/', { params });
    return response.data;
  },

  sendMessage: async (payload: CreateMessagePayload): Promise<Message> => {
    const response = await api.post('/chat/messages/', payload);
    return response.data;
  },

  markMessageAsRead: async (messageId: string): Promise<Message> => {
    const response = await api.post(`/chat/messages/${messageId}/mark_as_read/`);
    return response.data;
  },

  editMessage: async (messageId: string, content: string): Promise<Message> => {
    const response = await api.patch(`/chat/messages/${messageId}/edit/`, { content });
    return response.data;
  },

  deleteMessage: async (messageId: string): Promise<void> => {
    await api.delete(`/chat/messages/${messageId}/soft_delete/`);
  },

  // File Upload
  uploadFile: async (
    file: File,
    fileType: 'image' | 'video' | 'audio' | 'document',
    onUploadProgress?: (progressEvent: any) => void
  ): Promise<UploadFileResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', fileType);

    const response = await api.post('/chat/upload/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });

    return response.data;
  },
};

export default chatAPI;
