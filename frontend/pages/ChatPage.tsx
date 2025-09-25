import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../contexts/AuthContext';
import type { Chat, Message } from '~backend/auth/chat';
import { MessageSquare, Users, Send, Plus, Crown, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { UserSearchModal } from '../components/UserSearchModal';

export function ChatPage() {
  const { user, getAuthenticatedBackend, isSignedIn } = useAuth();
  const { toast } = useToast();
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isUserSearchOpen, setIsUserSearchOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<any>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChats = async () => {
    if (!user || !isSignedIn) {
      console.log('User not signed in, cannot load chats');
      setIsLoading(false);
      return;
    }
    
    const backend = getAuthenticatedBackend();
    try {
      console.log('Loading chats...');
      const response = await backend.auth.getChats();
      console.log('Chats loaded:', response.chats);
      setChats(response.chats);
    } catch (error: any) {
      console.error('Failed to load chats:', error);
      toast({ 
        title: "Error", 
        description: error?.message || "Could not load chats.", 
        variant: "destructive" 
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isSignedIn) {
      loadChats();
    }
  }, [user, isSignedIn]);

  useEffect(() => {
    if (!selectedChat || !isSignedIn) {
      // Clean up existing stream
      if (streamRef.current && typeof streamRef.current.close === 'function') {
        streamRef.current.close();
        streamRef.current = null;
      }
      return;
    }

    let isMounted = true;
    const backend = getAuthenticatedBackend();

    const connect = async () => {
      setIsConnecting(true);
      try {
        console.log('Loading messages for chat:', selectedChat.id);
        
        // Load initial messages
        const response = await backend.auth.getMessages({ chatId: selectedChat.id });
        console.log('Messages loaded:', response.messages);
        
        if (isMounted) {
          setMessages(response.messages);
        }

        // Establish WebSocket connection
        console.log('Establishing WebSocket connection...');
        const stream = await backend.auth.chatStream({ chatId: selectedChat.id });
        streamRef.current = stream;

        console.log('WebSocket connected, listening for messages...');
        for await (const message of stream) {
          if (!isMounted) break;
          console.log('Received message:', message);
          setMessages((prevMessages) => {
            // Avoid adding duplicate messages if already present
            if (prevMessages.find(m => m.id === message.id)) {
              return prevMessages;
            }
            return [...prevMessages, message];
          });
        }
      } catch (error: any) {
        if (isMounted) {
          console.error("Chat connection error:", error);
          toast({ 
            title: "Connection Error", 
            description: error?.message || "Lost connection to chat.", 
            variant: "destructive" 
          });
        }
      } finally {
        if (isMounted) {
          setIsConnecting(false);
        }
      }
    };

    connect();

    return () => {
      isMounted = false;
      if (streamRef.current && typeof streamRef.current.close === 'function') {
        streamRef.current.close();
        streamRef.current = null;
      }
    };
  }, [selectedChat, isSignedIn, getAuthenticatedBackend, toast]);

  const sendMessage = async () => {
    if (!selectedChat || !newMessage.trim() || isSending || !isSignedIn) return;
    const backend = getAuthenticatedBackend();

    setIsSending(true);
    try {
      console.log('Sending message:', newMessage);
      await backend.auth.sendMessage({
        chatId: selectedChat.id,
        content: newMessage.trim()
      });
      setNewMessage('');
    } catch (error: any) {
      console.error('Failed to send message:', error);
      toast({ 
        title: "Error", 
        description: error?.message || "Could not send message.", 
        variant: "destructive" 
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleChatCreated = async (chatId: string) => {
    // Reload chats to show the new chat
    await loadChats();
    
    // Find and select the new chat
    const newChat = chats.find(c => c.id === chatId);
    if (newChat) {
      setSelectedChat(newChat);
    }
  };

  const getChatDisplayName = (chat: Chat) => {
    if (chat.name) return chat.name;
    
    if (chat.isGroupChat) {
      return `Group Chat (${chat.participants.length})`;
    } else {
      const otherParticipant = chat.participants.find(p => p.userId !== user?.id);
      return otherParticipant?.username || "Unknown User";
    }
  };

  if (!isSignedIn) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="text-center py-12">
          <MessageSquare className="h-16 w-16 text-slate-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2 text-slate-200">Please sign in</h2>
          <p className="text-slate-400">You need to be signed in to access chat.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading chats...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-slate-100">Chat</h1>
        <p className="text-slate-400">Connect with fellow believers in your faith journey</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 h-[600px]">
        {/* Chat List */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-slate-100">
              <span>Conversations</span>
              <Button 
                size="sm" 
                variant="outline" 
                className="border-slate-600 text-slate-200 hover:bg-slate-700"
                onClick={() => setIsUserSearchOpen(true)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </CardTitle>
            <CardDescription className="text-slate-400">
              {user?.isPremium ? "Create group chats or message users directly" : "Message users directly"}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="space-y-1 max-h-[400px] overflow-y-auto">
              {chats.length === 0 ? (
                <div className="p-4 text-center text-slate-400">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 text-slate-500" />
                  <p className="text-sm">No conversations yet</p>
                </div>
              ) : (
                chats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => setSelectedChat(chat)}
                    className={`w-full text-left p-3 hover:bg-slate-700 transition-colors ${
                      selectedChat?.id === chat.id ? 'bg-slate-700' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {chat.isGroupChat ? (
                          <Users className="h-4 w-4 text-slate-400" />
                        ) : (
                          <MessageSquare className="h-4 w-4 text-slate-400" />
                        )}
                        <span className="font-medium text-slate-200 truncate">
                          {getChatDisplayName(chat)}
                        </span>
                        {chat.isGroupChat && (
                          <Crown className="h-3 w-3 text-yellow-400" />
                        )}
                      </div>
                    </div>
                    {chat.lastMessage && (
                      <p className="text-xs text-slate-400 mt-1 truncate">
                        {chat.lastMessage.senderUsername}: {chat.lastMessage.content}
                      </p>
                    )}
                  </button>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Chat Area */}
        <div className="lg:col-span-2">
          {selectedChat ? (
            <Card className="bg-slate-800 border-slate-700 h-full flex flex-col">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center space-x-2 text-slate-100">
                  {selectedChat.isGroupChat ? (
                    <Users className="h-5 w-5" />
                  ) : (
                    <MessageSquare className="h-5 w-5" />
                  )}
                  <span>{getChatDisplayName(selectedChat)}</span>
                  {selectedChat.isGroupChat && (
                    <Badge variant="outline" className="text-yellow-400 border-yellow-600">
                      Premium
                    </Badge>
                  )}
                  {isConnecting && (
                    <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                  )}
                </CardTitle>
                <CardDescription className="text-slate-400">
                  {selectedChat.participants.length} participant{selectedChat.participants.length !== 1 ? 's' : ''}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col p-0">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[400px]">
                  {messages.length === 0 ? (
                    <div className="text-center text-slate-400 py-8">
                      <MessageSquare className="h-8 w-8 mx-auto mb-2 text-slate-500" />
                      <p>No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    messages.map((message) => {
                      const isOwn = message.senderId === user?.id;
                      return (
                        <div
                          key={message.id}
                          className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-xs lg:max-w-md px-3 py-2 rounded-lg ${
                              isOwn
                                ? 'bg-sky-600 text-white'
                                : 'bg-slate-700 text-slate-200'
                            }`}
                          >
                            {!isOwn && (
                              <p className="text-xs font-medium mb-1 text-slate-300">
                                {message.senderUsername}
                              </p>
                            )}
                            <p className="text-sm">{message.content}</p>
                            <p className="text-xs mt-1 opacity-70">
                              {new Date(message.sentAt).toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="border-t border-slate-700 p-4">
                  <div className="flex space-x-2">
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type your message..."
                      className="flex-1 bg-slate-700 border-slate-600 text-slate-200"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          sendMessage();
                        }
                      }}
                    />
                    <Button
                      onClick={sendMessage}
                      disabled={!newMessage.trim() || isSending}
                      className="bg-sky-600 hover:bg-sky-500"
                    >
                      {isSending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-slate-800 border-slate-700 h-full flex items-center justify-center">
              <CardContent className="text-center">
                <MessageSquare className="h-16 w-16 text-slate-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2 text-slate-200">Select a conversation</h3>
                <p className="text-slate-400">Choose a chat from the sidebar to start messaging</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Premium Notice */}
      {!user?.isPremium && (
        <Card className="bg-yellow-900/20 border-yellow-700">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2 text-yellow-300">
              <Crown className="h-5 w-5" />
              <span className="font-medium">Upgrade to Premium for Group Chats</span>
            </div>
            <p className="text-yellow-200/80 text-sm mt-1">
              Create group conversations with up to 5 participants and enjoy premium features.
            </p>
          </CardContent>
        </Card>
      )}

      {/* User Search Modal */}
      <UserSearchModal
        isOpen={isUserSearchOpen}
        onClose={() => setIsUserSearchOpen(false)}
        onChatCreated={handleChatCreated}
      />
    </div>
  );
}
