'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  MessageSquare, Send, Paperclip, Smile, MoreVertical, ArrowLeft,
  Lock, Clock, CheckCircle, AlertCircle, XCircle, Image as ImageIcon,
  FileText, Video, Mic, X, Loader
} from 'lucide-react';
import DOMPurify from 'dompurify';
import toast from 'react-hot-toast';
import Header from '../components/Header';
import { chatAPI, type Conversation, type Message } from '../services/chat';
import useChatWebSocket from '../hooks/useChatWebSocket';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import logger from '../utils/logger';

const Chat: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const conversationIdParam = searchParams?.get('conversation');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState<{ id: string; name: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth < 768);
  const [showConversationList, setShowConversationList] = useState(true);
  const [showDiagnosisModal, setShowDiagnosisModal] = useState(false);
  const [diagnosis, setDiagnosis] = useState('');
  const [isEndingChat, setIsEndingChat] = useState(false);

  // Pagination states
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // File upload states
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingIntervalRef = useRef<NodeJS.Timeout>();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const unlockCheckIntervalRef = useRef<NodeJS.Timeout>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  // WebSocket connection
  const {
    isConnected,
    sendMessage: sendWSMessage,
    sendTypingIndicator,
    markMessagesAsRead,
  } = useChatWebSocket({
    conversationId: selectedConversation?.id || '',
    onMessage: (message) => {
      setMessages((prev) => {
        // Check if message already exists to prevent duplicates
        if (prev.some(m => m.id === message.id)) return prev;
        return [...prev, message];
      });
      scrollToBottom();
    },
    onTyping: (userId, userName, isTyping) => {
      if (userId !== user?.id) {
        if (isTyping) {
          setTypingUser({ id: userId, name: userName });
        } else {
          setTypingUser(null);
        }
      }
    },
    onMessagesRead: (messageIds) => {
      setMessages((prev) =>
        prev.map((msg) =>
          messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
        )
      );
    },
    onConversationStatusChanged: (status, endedBy, diagnosis) => {
      // Update the selected conversation status in real-time
      if (selectedConversation) {
        setSelectedConversation((prev) =>
          prev ? { ...prev, status: status as any } : null
        );

        // Also update in the conversations list
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === selectedConversation.id
              ? { ...conv, status: status as any }
              : conv
          )
        );

        // Show notification to user
        if (status === 'ended') {
          toast.info('Chat has ended', {
            description: endedBy === user?.id
              ? 'You have ended this chat'
              : 'The doctor has ended this chat',
          });
        }
      }
    },
  });

  // Load conversations
  useEffect(() => {
    loadConversations();
  }, []);

  // Handle conversation selection from URL
  useEffect(() => {
    if (conversationIdParam && conversations.length > 0) {
      const conversation = conversations.find((c) => c.id === conversationIdParam);
      if (conversation) {
        selectConversation(conversation);
      }
    }
  }, [conversationIdParam, conversations]);

  // Handle responsive view
  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Cleanup typing timeout on component unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // Check if locked chats should be unlocked
  useEffect(() => {
    if (selectedConversation && selectedConversation.status === 'locked') {
      const checkUnlock = async () => {
        try {
          const updated = await chatAPI.checkUnlock(selectedConversation.id);
          if (updated.status !== selectedConversation.status) {
            setSelectedConversation(updated);
            loadConversations(); // Refresh list
          }
        } catch (error) {
          logger.error('Error checking unlock:', error);
        }
      };

      // Check immediately
      checkUnlock();

      // Then check every 30 seconds
      unlockCheckIntervalRef.current = setInterval(checkUnlock, 30000);

      return () => {
        if (unlockCheckIntervalRef.current) {
          clearInterval(unlockCheckIntervalRef.current);
        }
      };
    }
  }, [selectedConversation?.id, selectedConversation?.status]);

  const loadConversations = async () => {
    try {
      setIsLoading(true);
      const data = await chatAPI.getConversations();
      // Handle both array and paginated response formats
      const conversationsList = Array.isArray(data) ? data : ((data as any).results || []);
      setConversations(conversationsList);
    } catch (error) {
      logger.error('Error loading conversations:', error);
      setConversations([]); // Set empty array on error
    } finally {
      setIsLoading(false);
    }
  };

  const selectConversation = async (conversation: Conversation) => {
    setSelectedConversation(conversation);
    setShowConversationList(false);
    setMessages([]);
    setNextCursor(null);
    setHasMore(false);

    try {
      const data = await chatAPI.getMessages(conversation.id, { limit: 50 });

      // API returns messages newest-first, so we need to reverse for display
      const msgs = data.results.reverse();
      setMessages(msgs);
      setNextCursor(data.next_cursor);
      setHasMore(data.has_more);

      scrollToBottom();

      // Mark unread messages as read
      const unreadMessageIds = msgs
        .filter((msg: Message) => !msg.is_read && msg.sender.id !== user?.id)
        .map((msg: Message) => msg.id);

      if (unreadMessageIds.length > 0) {
        markMessagesAsRead(unreadMessageIds);
      }
    } catch (error) {
      logger.error('Error loading messages:', error);
      setMessages([]);
    }
  };

  const loadMoreMessages = async () => {
    if (!selectedConversation || !hasMore || isLoadingMore || !nextCursor) return;

    setIsLoadingMore(true);

    try {
      // Save current scroll position
      const container = messagesContainerRef.current;
      const previousScrollHeight = container?.scrollHeight || 0;

      const data = await chatAPI.getMessages(selectedConversation.id, {
        cursor: nextCursor,
        limit: 50
      });

      // Prepend older messages (reverse since API returns newest first)
      const olderMessages = data.results.reverse();
      setMessages((prev) => [...olderMessages, ...prev]);
      setNextCursor(data.next_cursor);
      setHasMore(data.has_more);

      // Restore scroll position (maintain user's view)
      setTimeout(() => {
        if (container) {
          const newScrollHeight = container.scrollHeight;
          container.scrollTop = newScrollHeight - previousScrollHeight;
        }
      }, 0);
    } catch (error) {
      logger.error('Error loading more messages:', error);
      toast.error('Failed to load older messages');
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const element = e.currentTarget;
    // Load more when user scrolls to top
    if (element.scrollTop === 0 && hasMore && !isLoadingMore) {
      loadMoreMessages();
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getFileType = (file: File): 'image' | 'video' | 'audio' | 'document' => {
    const mimeType = file.type;
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    return 'document';
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    // Allow sending if either has text or files
    if (!messageInput.trim() && selectedFiles.length === 0) return;
    if (!selectedConversation) return;

    // Check if chat is locked
    if (selectedConversation.status === 'locked') {
      toast.error('Chat is locked', {
        description: 'This chat will unlock at your appointment time.',
      });
      return;
    }

    if (selectedConversation.status === 'ended') {
      toast.error('Chat has ended', {
        description: 'This consultation has been completed.',
      });
      return;
    }

    const content = messageInput.trim();
    setMessageInput('');
    setIsTyping(false);
    sendTypingIndicator(false);

    // If files are selected, upload them first, then send with attachment URLs
    if (selectedFiles.length > 0) {
      setUploadingFile(true);

      try {
        for (let i = 0; i < selectedFiles.length; i++) {
          const file = selectedFiles[i];
          const fileType = getFileType(file);

          logger.log('Uploading file:', file.name, fileType);

          // Upload file with progress tracking
          const uploadResult = await chatAPI.uploadFile(
            file,
            fileType,
            (progressEvent: any) => {
              const percentCompleted = Math.round(
                (progressEvent.loaded * 100) / progressEvent.total
              );
              setUploadProgress(percentCompleted);
            }
          );

          // Send message with attachment via WebSocket
          sendWSMessage(
            content || `Sent a ${fileType}`,
            fileType,
            uploadResult.url,
            uploadResult.filename
          );
        }

        handleCancelAllFiles();
      } catch (error) {
        logger.error('Error uploading file:', error);
        toast.error('Upload failed', {
          description: 'Failed to upload file. Please try again.',
        });
      } finally {
        setUploadingFile(false);
        setUploadProgress(0);
      }
    } else if (content) {
      // Send text-only message via WebSocket
      sendWSMessage(content);
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageInput(e.target.value);

    if (!isTyping) {
      setIsTyping(true);
      sendTypingIndicator(true);
    }

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      sendTypingIndicator(false);
    }, 2000);
  };

  const handleEndChat = async () => {
    if (!selectedConversation || !diagnosis.trim()) {
      toast.error('Diagnosis required', {
        description: 'Please enter a diagnosis before ending the chat.',
      });
      return;
    }

    setIsEndingChat(true);
    try {
      const updated = await chatAPI.endChat(selectedConversation.id, diagnosis.trim());
      setSelectedConversation(updated);
      setShowDiagnosisModal(false);
      setDiagnosis('');
      loadConversations(); // Refresh list
      toast.success('Chat ended successfully', {
        description: 'Your diagnosis has been submitted.',
      });
    } catch (error: any) {
      logger.error('Error ending chat:', error);
      toast.error('Failed to end chat', {
        description: error.response?.data?.error || 'Please try again.',
      });
    } finally {
      setIsEndingChat(false);
    }
  };

  // File handling functions
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>, fileType: string) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    setSelectedFiles(prev => [...prev, ...files]);
    setShowAttachmentMenu(false);

    // Create previews for images
    if (fileType === 'image') {
      const newPreviews: string[] = [];
      files.forEach(file => {
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onloadend = () => {
            newPreviews.push(reader.result as string);
            if (newPreviews.length === files.length) {
              setFilePreviews(prev => [...prev, ...newPreviews]);
            }
          };
          reader.readAsDataURL(file);
        }
      });
    }

    logger.log('Files selected:', files.length, fileType);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setFilePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleCancelAllFiles = () => {
    setSelectedFiles([]);
    setFilePreviews([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
    if (audioInputRef.current) audioInputRef.current.value = '';
  };

  const handleVoiceRecording = async () => {
    if (isRecordingVoice && mediaRecorder) {
      // Stop recording
      mediaRecorder.stop();
      setIsRecordingVoice(false);

      // Clear duration interval
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      setRecordingDuration(0);

      toast.success('Recording stopped', {
        description: 'Processing your voice message...',
      });
    } else {
      // Start recording
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        // Check for supported MIME types
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : 'audio/mp4';

        const recorder = new MediaRecorder(stream, { mimeType });
        const audioChunks: Blob[] = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            audioChunks.push(e.data);
          }
        };

        recorder.onstop = async () => {
          // Stop all audio tracks
          stream.getTracks().forEach(track => track.stop());

          // Create audio blob
          const audioBlob = new Blob(audioChunks, { type: mimeType });

          // Check file size (max 10MB)
          if (audioBlob.size > 10 * 1024 * 1024) {
            toast.error('Recording too large', {
              description: 'Voice message must be less than 10MB.',
            });
            return;
          }

          // Create file from blob
          const audioFile = new File(
            [audioBlob],
            `voice-${Date.now()}.${mimeType.includes('webm') ? 'webm' : 'm4a'}`,
            { type: mimeType }
          );

          // Upload and send voice message
          try {
            setUploadingFile(true);
            const uploadResult = await chatAPI.uploadFile(
              audioFile,
              'audio',
              (progressEvent: any) => {
                const percentCompleted = Math.round(
                  (progressEvent.loaded * 100) / progressEvent.total
                );
                setUploadProgress(percentCompleted);
              }
            );

            sendWSMessage(
              'Voice message',
              'audio',
              uploadResult.url,
              uploadResult.filename
            );

            toast.success('Voice message sent!');
          } catch (error) {
            logger.error('Error uploading voice message:', error);
            toast.error('Upload failed', {
              description: 'Failed to upload voice message. Please try again.',
            });
          } finally {
            setUploadingFile(false);
            setUploadProgress(0);
          }
        };

        recorder.start();
        setMediaRecorder(recorder);
        setIsRecordingVoice(true);
        setRecordingDuration(0);

        // Start duration counter
        recordingIntervalRef.current = setInterval(() => {
          setRecordingDuration(prev => prev + 1);
        }, 1000);

        toast.success('Recording started', {
          description: 'Tap the microphone again to stop and send.',
        });

      } catch (error: any) {
        logger.error('Failed to start recording:', error);

        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
          toast.error('Microphone access denied', {
            description: 'Please grant microphone permission to record voice messages.',
          });
        } else {
          toast.error('Recording failed', {
            description: 'Could not access microphone. Please try again.',
          });
        }
      }
    }
  };

  const formatMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatConversationTime = (timestamp: string | null) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'locked':
        return <Lock className="h-4 w-4 text-yellow-600" />;
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'ended':
        return <XCircle className="h-4 w-4 text-gray-600" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'locked':
        return 'Locked until appointment';
      case 'active':
        return 'Active';
      case 'ended':
        return 'Ended';
      default:
        return status;
    }
  };

  const canSendMessage = () => {
    if (!selectedConversation) return false;
    if (selectedConversation.status === 'ended') return false;
    if (selectedConversation.status === 'locked') return false;
    return true;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="h-[calc(100vh-4rem)] flex">
        {/* Conversations List */}
        {(!isMobileView || showConversationList) && (
          <div className="w-full md:w-80 border-r border-gray-200 bg-white flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-800 flex items-center">
                <MessageSquare className="mr-2 h-6 w-6 text-primary-600" />
                {t('common.messages') || 'Messages'}
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto">
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
              ) : conversations.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <MessageSquare className="mx-auto h-12 w-12 mb-3 opacity-30" />
                  <p>{t('chat.noConversations') || 'No conversations yet'}</p>
                </div>
              ) : (
                conversations.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => selectConversation(conv)}
                    className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition ${
                      selectedConversation?.id === conv.id ? 'bg-primary-50' : ''
                    }`}
                  >
                    <div className="flex items-start">
                      <div className="flex-shrink-0">
                        {conv.other_participant.avatar ? (
                          <img
                            src={conv.other_participant.avatar}
                            alt={conv.other_participant.full_name}
                            className="h-12 w-12 rounded-full"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-full bg-primary-200 flex items-center justify-center text-primary-700 font-semibold">
                            {conv.other_participant.full_name.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>

                      <div className="ml-3 flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-gray-900 truncate flex items-center">
                            {conv.other_participant.full_name}
                            <span className="ml-2">{getStatusIcon(conv.status)}</span>
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatConversationTime(conv.last_message_at)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-1">
                          <p className="text-sm text-gray-600 truncate">
                            {conv.last_message?.content || 'No messages yet'}
                          </p>
                          {conv.unread_count > 0 && (
                            <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold text-white bg-primary-600 rounded-full">
                              {conv.unread_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Chat Area */}
        {(!isMobileView || !showConversationList) && (
          <div className="flex-1 flex flex-col bg-white">
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-white">
                  <div className="flex items-center">
                    {isMobileView && (
                      <button
                        onClick={() => setShowConversationList(true)}
                        className="mr-3 text-gray-600 hover:text-gray-900"
                      >
                        <ArrowLeft className="h-5 w-5" />
                      </button>
                    )}

                    {selectedConversation.other_participant.avatar ? (
                      <img
                        src={selectedConversation.other_participant.avatar}
                        alt={selectedConversation.other_participant.full_name}
                        className="h-10 w-10 rounded-full"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-primary-200 flex items-center justify-center text-primary-700 font-semibold">
                        {selectedConversation.other_participant.full_name.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="ml-3">
                      <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                        {selectedConversation.other_participant.full_name}
                        <span className="ml-2">{getStatusIcon(selectedConversation.status)}</span>
                      </h3>
                      {isConnected && typingUser ? (
                        <p className="text-xs text-primary-600 italic">typing...</p>
                      ) : (
                        <p className="text-xs text-gray-500">{getStatusText(selectedConversation.status)}</p>
                      )}
                    </div>
                  </div>

                  {user?.is_doctor && selectedConversation.status === 'active' && (
                    <button
                      onClick={() => setShowDiagnosisModal(true)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-semibold"
                    >
                      End Chat
                    </button>
                  )}
                </div>

                {/* Chat Locked Notice */}
                {selectedConversation.status === 'locked' && (
                  <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mx-4 mt-4">
                    <div className="flex items-start">
                      <Clock className="h-5 w-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-yellow-800">
                          Chat Locked
                        </p>
                        <p className="text-sm text-yellow-700 mt-1">
                          This chat will unlock 5 minutes before your appointment time.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Chat Ended Notice */}
                {selectedConversation.status === 'ended' && selectedConversation.diagnosis && (
                  <div className="bg-gray-50 border-l-4 border-gray-400 p-4 mx-4 mt-4">
                    <div className="flex items-start">
                      <CheckCircle className="h-5 w-5 text-gray-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">
                          Consultation Completed
                        </p>
                        {user?.is_patient && (
                          <div className="mt-2 p-3 bg-white rounded border border-gray-200">
                            <p className="text-xs font-semibold text-gray-700 mb-1">Diagnosis:</p>
                            <p className="text-sm text-gray-800 whitespace-pre-wrap">{selectedConversation.diagnosis}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Messages */}
                <div
                  ref={messagesContainerRef}
                  onScroll={handleScroll}
                  className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50"
                >
                  {/* Loading older messages indicator */}
                  {isLoadingMore && (
                    <div className="flex justify-center py-3">
                      <div className="flex items-center space-x-2 text-gray-500">
                        <Loader className="h-4 w-4 animate-spin" />
                        <span className="text-sm">Loading older messages...</span>
                      </div>
                    </div>
                  )}

                  {/* Show indicator if there are more messages to load */}
                  {hasMore && !isLoadingMore && (
                    <div className="flex justify-center py-2">
                      <button
                        onClick={loadMoreMessages}
                        className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                      >
                        Load older messages
                      </button>
                    </div>
                  )}

                  {messages.map((message) => {
                    const isOwnMessage = message.sender.id === user?.id;
                    const isSystemMessage = message.message_type === 'system';

                    if (isSystemMessage) {
                      // Sanitize HTML to prevent XSS attacks
                      const sanitizedContent = DOMPurify.sanitize(
                        message.content
                          .replace(/\n/g, '<br/>')
                          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                      );

                      return (
                        <div key={message.id} className="flex justify-center">
                          <div className="max-w-md bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-800">
                            <div dangerouslySetInnerHTML={{ __html: sanitizedContent }} />
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={message.id}
                        className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-xs md:max-w-md lg:max-w-lg xl:max-w-xl rounded-2xl px-4 py-2 ${
                            isOwnMessage
                              ? 'bg-primary-600 text-white'
                              : 'bg-white text-gray-900 border border-gray-200'
                          }`}
                        >
                          {!isOwnMessage && (
                            <p className="text-xs font-semibold mb-1 text-gray-600">
                              {message.sender.full_name}
                            </p>
                          )}

                          {/* Media Content */}
                          {message.message_type === 'image' && message.attachment_url && (
                            <div className="mb-2">
                              <img
                                src={message.attachment_url}
                                alt={message.attachment_name || 'Image'}
                                className="max-w-full rounded-lg cursor-pointer hover:opacity-90 transition"
                                onClick={() => window.open(message.attachment_url, '_blank')}
                                title="Click to open in new tab"
                              />
                            </div>
                          )}

                          {message.message_type === 'video' && message.attachment_url && (
                            <div className="mb-2">
                              <video
                                controls
                                className="max-w-full rounded-lg"
                                src={message.attachment_url}
                              >
                                Your browser does not support video playback.
                              </video>
                            </div>
                          )}

                          {message.message_type === 'audio' && message.attachment_url && (
                            <div className="mb-2">
                              <audio controls className="w-full">
                                <source src={message.attachment_url} />
                                Your browser does not support audio playback.
                              </audio>
                            </div>
                          )}

                          {(message.message_type === 'document' || message.message_type === 'file') && message.attachment_url && (
                            <a
                              href={message.attachment_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`flex items-center space-x-2 mb-2 p-2 rounded-lg transition ${
                                isOwnMessage
                                  ? 'bg-primary-700 hover:bg-primary-800'
                                  : 'bg-gray-100 hover:bg-gray-200'
                              }`}
                            >
                              <FileText className="h-5 w-5 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {message.attachment_name || 'Document'}
                                </p>
                              </div>
                            </a>
                          )}

                          {/* Text Content */}
                          {message.content && (
                            <p className="text-sm break-words whitespace-pre-wrap">{message.content}</p>
                          )}

                          <div className="flex items-center justify-end mt-1 space-x-2">
                            <p
                              className={`text-xs ${
                                isOwnMessage ? 'text-primary-100' : 'text-gray-500'
                              }`}
                            >
                              {formatMessageTime(message.created_at)}
                            </p>
                            {isOwnMessage && message.is_read && (
                              <span className="text-xs text-primary-100">✓✓</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="p-4 border-t border-gray-200 bg-white">
                  {canSendMessage() ? (
                    <>
                      {/* File Preview */}
                      {selectedFiles.length > 0 && (
                        <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-semibold text-gray-700">
                              {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} selected
                            </p>
                            <button
                              onClick={handleCancelAllFiles}
                              className="text-xs text-red-600 hover:text-red-700 font-medium"
                            >
                              Remove All
                            </button>
                          </div>
                          <div className="space-y-2">
                            {selectedFiles.map((file, index) => (
                              <div key={index} className="flex items-center justify-between p-2 bg-white rounded border border-gray-200">
                                <div className="flex items-center space-x-3">
                                  {filePreviews[index] ? (
                                    <img src={filePreviews[index]} alt="Preview" className="h-12 w-12 object-cover rounded" />
                                  ) : (
                                    <div className="h-12 w-12 bg-gray-200 rounded flex items-center justify-center">
                                      <FileText className="h-6 w-6 text-gray-400" />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                                    <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleRemoveFile(index)}
                                  className="text-gray-400 hover:text-red-600 transition ml-2"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Hidden File Inputs */}
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleFileSelect(e, 'image')}
                        className="hidden"
                      />
                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/*"
                        onChange={(e) => handleFileSelect(e, 'video')}
                        className="hidden"
                      />
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,.txt,.xls,.xlsx"
                        multiple
                        onChange={(e) => handleFileSelect(e, 'document')}
                        className="hidden"
                      />

                      <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
                        {/* Attachment Menu */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
                            className="text-gray-500 hover:text-primary-600 p-2 rounded-full hover:bg-gray-100 transition"
                          >
                            <Paperclip className="h-5 w-5" />
                          </button>

                          {/* Attachment Options Popup */}
                          {showAttachmentMenu && (
                            <div className="absolute bottom-full left-0 mb-2 bg-white rounded-lg shadow-lg border border-gray-200 p-2 w-48 z-10">
                              <button
                                type="button"
                                onClick={() => {
                                  imageInputRef.current?.click();
                                  setShowAttachmentMenu(false);
                                }}
                                className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition text-left"
                              >
                                <ImageIcon className="h-5 w-5 text-blue-600" />
                                <span className="text-sm font-medium text-gray-700">Image</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  videoInputRef.current?.click();
                                  setShowAttachmentMenu(false);
                                }}
                                className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition text-left"
                              >
                                <Video className="h-5 w-5 text-purple-600" />
                                <span className="text-sm font-medium text-gray-700">Video</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  fileInputRef.current?.click();
                                  setShowAttachmentMenu(false);
                                }}
                                className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition text-left"
                              >
                                <FileText className="h-5 w-5 text-green-600" />
                                <span className="text-sm font-medium text-gray-700">Document</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleVoiceRecording();
                                  setShowAttachmentMenu(false);
                                }}
                                className="w-full flex items-center space-x-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition text-left"
                              >
                                <Mic className="h-5 w-5 text-red-600" />
                                <span className="text-sm font-medium text-gray-700">Voice Message</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <input
                          type="text"
                          value={messageInput}
                          onChange={handleTyping}
                          placeholder={t('chat.typeMessage') || 'Type a message...'}
                          className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />

                        {messageInput.trim() || selectedFiles.length > 0 ? (
                          <button
                            type="submit"
                            disabled={(!messageInput.trim() && selectedFiles.length === 0) || !isConnected}
                            className="bg-primary-600 text-white p-2 rounded-full hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                          >
                            <Send className="h-5 w-5" />
                          </button>
                        ) : (
                          <div className="flex items-center space-x-2">
                            {isRecordingVoice && (
                              <div className="flex items-center space-x-2 bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-medium">
                                <span className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></span>
                                <span>{Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}</span>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={handleVoiceRecording}
                              className={`${isRecordingVoice ? 'bg-red-600 animate-pulse' : 'bg-primary-600'} text-white p-2 rounded-full hover:bg-primary-700 transition`}
                              title={isRecordingVoice ? 'Stop recording' : 'Start voice recording'}
                            >
                              <Mic className="h-5 w-5" />
                            </button>
                          </div>
                        )}
                      </form>
                    </>
                  ) : (
                    <div className="text-center text-gray-500 text-sm py-2">
                      {selectedConversation.status === 'locked' && 'Chat is locked until appointment time'}
                      {selectedConversation.status === 'ended' && 'This chat has ended'}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <MessageSquare className="mx-auto h-16 w-16 text-gray-300 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">
                    {t('chat.selectConversation') || 'Select a conversation'}
                  </h3>
                  <p className="text-gray-500">
                    {t('chat.selectConversationMessage') ||
                      'Choose a conversation from the list to start chatting'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Diagnosis Modal */}
      {showDiagnosisModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-2xl font-bold text-gray-900">End Consultation & Submit Diagnosis</h3>
              <p className="text-sm text-gray-600 mt-1">
                Please provide your diagnosis before ending the consultation. The patient will be able to see this.
              </p>
            </div>

            <div className="p-6">
              <label htmlFor="diagnosis" className="block text-sm font-semibold text-gray-700 mb-2">
                Diagnosis<span className="text-red-600">*</span>
              </label>
              <textarea
                id="diagnosis"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                rows={12}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Enter your diagnosis, treatment plan, and recommendations..."
              />
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDiagnosisModal(false);
                  setDiagnosis('');
                }}
                className="px-6 py-2 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleEndChat}
                disabled={!diagnosis.trim() || isEndingChat}
                className="px-6 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition font-semibold"
              >
                {isEndingChat ? 'Ending Chat...' : 'End Chat & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;
