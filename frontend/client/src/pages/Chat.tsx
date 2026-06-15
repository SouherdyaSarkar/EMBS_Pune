import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useChat } from '@/contexts/ChatContext';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  Menu,
  X,
  Plus,
  Trash2,
  Mic,
  Send,
  Play,
  Pause,
  Volume2,
  Clock,
  MessageSquare,
  LogOut,
} from 'lucide-react';

/**
 * Main Chat Interface
 * Clinical Minimalism: Professional, empathetic doctor-assisted experience
 * - Collapsible sidebar with conversation history
 * - Central chat layout with doctor avatar integration
 * - Multimodal input (text + voice)
 * - TTS playback controls for AI responses
 */

export default function Chat() {
  const { user, signOut } = useAuth();
  const { conversations, currentConversation, isLoading, createConversation, selectConversation, sendMessage } = useChat();
  const [, setLocation] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  if (!user) {
    setLocation('/');
    return null;
  }

  // Initialize first conversation if none exists
  useEffect(() => {
    if (conversations.length === 0) {
      createConversation('New Consultation');
    }
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentConversation?.messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || !currentConversation) return;

    const message = inputValue;
    setInputValue('');
    await sendMessage(message);
  };

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const audioUrl = URL.createObjectURL(audioBlob);
        // Mock transcription - replace with actual speech-to-text API
        const transcribedText = 'I have been experiencing chest pain for the past two days';
        setInputValue(transcribedText);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handlePlayAudio = (messageId: string) => {
    if (playingMessageId === messageId) {
      setPlayingMessageId(null);
    } else {
      setPlayingMessageId(messageId);
      // Mock TTS playback - replace with actual TTS API
      setTimeout(() => setPlayingMessageId(null), 3000);
    }
  };

  const handleNewConversation = () => {
    createConversation('New Consultation');
    setSidebarOpen(false);
  };

  const handleSignOut = () => {
    signOut();
    setLocation('/');
  };

  return (
    <div className="h-screen bg-background flex overflow-hidden">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'w-64' : 'w-0'
        } bg-card border-r border-border transition-all duration-300 ease-out flex flex-col overflow-hidden`}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold text-foreground">Conversations</h2>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 hover:bg-secondary rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* New Conversation Button */}
        <button
          onClick={handleNewConversation}
          className="m-4 flex items-center justify-center gap-2 bg-primary text-white rounded-lg px-4 py-2 font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>

        {/* Conversation History */}
        <div className="flex-1 overflow-y-auto space-y-2 px-4">
          {conversations.map(conv => (
            <button
              key={conv.id}
              onClick={() => selectConversation(conv.id)}
              className={`w-full text-left px-3 py-2 rounded-lg transition-colors duration-150 flex items-start justify-between group ${
                currentConversation?.id === conv.id
                  ? 'bg-primary/10 text-primary'
                  : 'text-foreground hover:bg-secondary'
              }`}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{conv.title}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {conv.messages.length} messages
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  // Delete conversation - implement deleteConversation
                }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-100 rounded transition-all"
              >
                <Trash2 className="w-3 h-3 text-red-600" />
              </button>
            </button>
          ))}
        </div>

        {/* Sidebar Footer */}
        <div className="border-t border-border p-4 space-y-2">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 text-foreground hover:bg-secondary rounded-lg px-3 py-2 transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="border-b border-border bg-card px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-secondary rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                {currentConversation?.title || 'Chat'}
              </h1>
              <p className="text-xs text-muted-foreground">
                Welcome, {user.name}
              </p>
            </div>
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Doctor Avatar & Welcome */}
          {(!currentConversation?.messages || currentConversation.messages.length === 0) && (
            <div className="flex flex-col items-center justify-center h-full space-y-6 text-center">
              {/* Doctor Avatar - Subtle, professional */}
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center border-2 border-primary/30">
                <MessageSquare className="w-12 h-12 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">
                  Hello, {user.name}
                </h2>
                <p className="text-muted-foreground max-w-md">
                  I'm your medical triage assistant. Please describe your symptoms or health concerns, 
                  and I'll help route you to the appropriate medical department.
                </p>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md">
                <p className="text-sm text-blue-900">
                  <strong>💡 Quick Tips:</strong> You can use voice input by clicking the microphone button, 
                  or type your symptoms directly.
                </p>
              </div>
            </div>
          )}

          {/* Messages */}
          {currentConversation?.messages.map(message => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-xs md:max-w-md lg:max-w-lg`}>
                {/* Message Bubble */}
                <div
                  className={`chat-bubble ${
                    message.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{message.content}</p>
                  <p className={`text-xs mt-2 ${
                    message.role === 'user' ? 'text-white/70' : 'text-muted-foreground'
                  }`}>
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                {/* TTS Controls for AI Messages */}
                {message.role === 'assistant' && (
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => handlePlayAudio(message.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        playingMessageId === message.id
                          ? 'bg-primary/10 text-primary'
                          : 'hover:bg-secondary text-muted-foreground'
                      }`}
                      title="Play audio response"
                    >
                      {playingMessageId === message.id ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </button>
                    <span className="text-xs text-muted-foreground">
                      {playingMessageId === message.id ? 'Playing...' : 'Listen'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex justify-start">
              <div className="chat-bubble chat-bubble-ai">
                <div className="flex gap-2">
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t border-border bg-card p-6">
          <div className="max-w-4xl mx-auto">
            {/* Medical Disclaimer Mini */}
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
              <div className="text-xs text-red-800">
                <strong>Note:</strong> This is not a diagnostic tool. Always consult a healthcare provider.
              </div>
            </div>

            {/* Input Controls */}
            <div className="flex gap-3 items-end">
              {/* Text Input */}
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder="Describe your symptoms or health concern..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  disabled={isLoading}
                  className="rounded-lg"
                />
              </div>

              {/* Voice Input Button - Prominent & Distinctive */}
              <button
                onClick={isRecording ? handleStopRecording : handleStartRecording}
                className={`btn-voice ${isRecording ? 'listening' : ''}`}
                title={isRecording ? 'Stop recording' : 'Start voice input'}
              >
                <Mic className="w-6 h-6" />
              </button>

              {/* Send Button */}
              <Button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isLoading}
                className="bg-primary hover:bg-primary/90 text-white rounded-lg px-6 h-10"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>

            {/* Recording Status */}
            {isRecording && (
              <div className="mt-3 flex items-center gap-2 text-sm text-primary">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                Listening... Click the microphone again to stop
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
