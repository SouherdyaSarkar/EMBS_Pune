import React, { createContext, useContext, useState } from 'react';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  audioUrl?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

interface ChatContextType {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  isLoading: boolean;
  createConversation: (title: string) => Conversation;
  selectConversation: (id: string) => void;
  addMessage: (role: 'user' | 'assistant', content: string, audioUrl?: string) => ChatMessage;
  deleteConversation: (id: string) => void;
  sendMessage: (content: string) => Promise<string>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const createConversation = (title: string): Conversation => {
    const newConversation: Conversation = {
      id: 'conv_' + Math.random().toString(36).substr(2, 9),
      title,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setConversations(prev => [newConversation, ...prev]);
    setCurrentConversation(newConversation);
    return newConversation;
  };

  const selectConversation = (id: string) => {
    const conversation = conversations.find(c => c.id === id);
    if (conversation) {
      setCurrentConversation(conversation);
    }
  };

  const addMessage = (role: 'user' | 'assistant', content: string, audioUrl?: string): ChatMessage => {
    if (!currentConversation) {
      throw new Error('No conversation selected');
    }

    const newMessage: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substr(2, 9),
      role,
      content,
      timestamp: new Date(),
      audioUrl,
    };

    setConversations(prev =>
      prev.map(conv =>
        conv.id === currentConversation.id
          ? {
              ...conv,
              messages: [...conv.messages, newMessage],
              updatedAt: new Date(),
            }
          : conv
      )
    );

    setCurrentConversation(prev =>
      prev
        ? {
            ...prev,
            messages: [...prev.messages, newMessage],
            updatedAt: new Date(),
          }
        : null
    );

    return newMessage;
  };

  const deleteConversation = (id: string) => {
    setConversations(prev => prev.filter(c => c.id !== id));
    if (currentConversation?.id === id) {
      setCurrentConversation(conversations[0] || null);
    }
  };

  const sendMessage = async (content: string): Promise<string> => {
    setIsLoading(true);
    try {
      // Add user message
      addMessage('user', content);

      // Simulate API call to get AI response
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Mock AI response - replace with actual API call
      const mockResponses = [
        'Thank you for sharing that information. Based on what you\'ve described, I\'d recommend scheduling an appointment with a general practitioner or visiting an urgent care clinic.',
        'I understand your concern. These symptoms could be related to several conditions. A healthcare professional should evaluate you to provide an accurate diagnosis.',
        'That\'s helpful context. Combined with your medical history, I\'d suggest consulting with a specialist in that area.',
        'Thank you for that additional detail. Let me help route you to the appropriate department for further evaluation.',
      ];

      const aiResponse = mockResponses[Math.floor(Math.random() * mockResponses.length)];
      const assistantMessage = addMessage('assistant', aiResponse);

      return aiResponse;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ChatContext.Provider
      value={{
        conversations,
        currentConversation,
        isLoading,
        createConversation,
        selectConversation,
        addMessage,
        deleteConversation,
        sendMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
