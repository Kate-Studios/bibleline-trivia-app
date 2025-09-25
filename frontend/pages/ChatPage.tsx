import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { MessageSquare, Users, Send, Plus, Crown, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '../lib/supabase';

interface Chat {
  id: string;
  name?: string;
  is_group_chat: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  sent_at: string;
  sender?: {
    username: string;
    full_name?: string;
  };
}

export function ChatPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (user) {
      loadChats();
    }
  }, [user]);

  useEffect(() => {
    if (selectedChat) {
      loadMessages(selectedChat.id);
    }
  }, [selectedChat]);

  const loadChats = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('chats')
        .select(`
          *,
          chat_participants!inner(user_id)
        `)
        .eq('chat_participants.user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) {
        throw error;
      }

      setChats(data || []);
    } catch (error: any) {
      console.error('Failed to load chats:', error);
      toast({
        title: "Error",
        description: "Failed to load chats. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (chatId: string) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:users(username, full_name)
        `)
        .eq('chat_id', chatId)
        .order('sent_at', { ascending: true });

      if (error) {
        throw error;
      }

      setMessages(data || []);
    } catch (error: any) {
      console.error('Failed to load messages:', error);
      toast({
        title: "Error",
        description: "Failed to load messages. Please try again.",
        variant: "destructive",
      });
    }
  };

  const sendMessage = async () => {
    if (!user || !selectedChat || !newMessage.trim() || sending) return;

    setSending(true);
    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          chat_id: selectedChat.id,
          sender_id: user.id,
          content: newMessage.trim()
        });

      if (error) {
        throw error;
      }

      setNewMessage('');
      // Reload messages to show the new one
      await loadMessages(selectedChat.id);
    } catch (error: any) {
      console.error('Failed to send message:', error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const createNewChat = async () => {
    if (!user) return;

    try {
      // Create a general chat for now
      const { data: chatData, error: chatError } = await supabase
        .from('chats')
        .insert({
          name: 'General Discussion',
          is_group_chat: true,
          created_by: user.id
        })
        .select()
        .single();

      if (chatError) {
        throw chatError;
      }

      // Add user to the chat
      const { error: participantError } = await supabase
        .from('chat_participants')
        .insert({
          chat_id: chatData.id,
          user_id: user.id
        });

      if (participantError) {
        throw participantError;
      }

      await loadChats();
      setSelectedChat(chatData);

      toast({
        title: "Chat Created",
        description: "New chat created successfully!",
      });
    } catch (error: any) {
      console.error('Failed to create chat:', error);
      toast({
        title: "Error",
        description: "Failed to create chat. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <div className="text-center text-slate-400 py-12">
        <MessageSquare className="h-16 w-16 mx-auto mb-4 text-slate-500" />
        <h2 className="text-xl font-semibold mb-2">Please log in</h2>
        <p>You need to be signed in to access chat.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center text-slate-400 py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
        <p>Loading chats...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
        {/* Chat List */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2 text-slate-100">
                <MessageSquare className="h-5 w-5" />
                <span>Chats</span>
              </CardTitle>
              <Button onClick={createNewChat} size="sm" className="bg-sky-600 hover:bg-sky-500">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="space-y-1">
              {chats.length === 0 ? (
                <div className="p-4 text-center text-slate-400">
                  <p className="text-sm">No chats yet.</p>
                  <p className="text-xs">Create a new chat to get started!</p>
                </div>
              ) : (
                chats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => setSelectedChat(chat)}
                    className={`w-full p-3 text-left hover:bg-slate-700 transition-colors ${
                      selectedChat?.id === chat.id ? 'bg-slate-700' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      {chat.is_group_chat ? (
                        <Users className="h-4 w-4 text-sky-400" />
                      ) : (
                        <MessageSquare className="h-4 w-4 text-sky-400" />
                      )}
                      <span className="text-slate-200 font-medium">
                        {chat.name || 'Unnamed Chat'}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Chat Messages */}
        <div className="lg:col-span-2">
          {selectedChat ? (
            <Card className="bg-slate-800 border-slate-700 h-full flex flex-col">
              <CardHeader className="flex-shrink-0">
                <CardTitle className="flex items-center space-x-2 text-slate-100">
                  {selectedChat.is_group_chat ? (
                    <Users className="h-5 w-5 text-sky-400" />
                  ) : (
                    <MessageSquare className="h-5 w-5 text-sky-400" />
                  )}
                  <span>{selectedChat.name || 'Chat'}</span>
                  {selectedChat.is_group_chat && (
                    <Badge variant="outline" className="text-slate-300 border-slate-600">
                      Group
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>

              {/* Messages */}
              <CardContent className="flex-1 flex flex-col p-0">
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.length === 0 ? (
                    <div className="text-center text-slate-400">
                      <p>No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.sender_id === user.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-xs lg:max-w-md px-3 py-2 rounded-lg ${
                            message.sender_id === user.id
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-700 text-slate-200'
                          }`}
                        >
                          {message.sender_id !== user.id && (
                            <div className="text-xs opacity-75 mb-1">
                              {message.sender?.full_name || message.sender?.username || 'Unknown'}
                            </div>
                          )}
                          <div>{message.content}</div>
                          <div className="text-xs opacity-75 mt-1">
                            {new Date(message.sent_at).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="p-4 border-t border-slate-700">
                  <div className="flex space-x-2">
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type a message..."
                      className="bg-slate-700 border-slate-600 text-slate-200"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          sendMessage();
                        }
                      }}
                    />
                    <Button
                      onClick={sendMessage}
                      disabled={!newMessage.trim() || sending}
                      className="bg-sky-600 hover:bg-sky-500"
                    >
                      {sending ? (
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
              <CardContent>
                <div className="text-center text-slate-400">
                  <MessageSquare className="h-16 w-16 mx-auto mb-4 text-slate-500" />
                  <h3 className="text-lg font-semibold mb-2">Select a Chat</h3>
                  <p>Choose a chat from the sidebar to start messaging.</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}