import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { useChat, useChatMessages } from '../hooks/useSupabaseChat';
import { useFriends } from '../hooks/useSupabase';
import { MessageSquare, Users, Send, Plus, Crown, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export function SupabaseChatPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { chats, loading: chatsLoading, createChat } = useChat();
  const { friends } = useFriends();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showFriendsList, setShowFriendsList] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, loading: messagesLoading, sendMessage } = useChatMessages(selectedChatId);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const selectedChat = chats.find(c => c.id === selectedChatId);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || isSending) return;

    setIsSending(true);
    const { error } = await sendMessage(newMessage);

    if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive"
      });
    } else {
      setNewMessage('');
    }

    setIsSending(false);
  };

  const handleCreateChat = async (friendId: string) => {
    const { error } = await createChat([friendId], false);
    
    if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive"
      });
    } else {
      setShowFriendsList(false);
      toast({
        title: "Chat Created",
        description: "You can now start chatting!",
      });
    }
  };

  const getChatDisplayName = (chat: any) => {
    if (chat.name) return chat.name;
    
    if (chat.is_group_chat) {
      return `Group Chat (${chat.participants.length})`;
    } else {
      const otherParticipant = chat.participants.find((p: any) => p.user_id !== user?.id);
      return otherParticipant?.users?.username || "Unknown User";
    }
  };

  if (!user) {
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

  if (chatsLoading) {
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
        <p className="text-slate-400">Connect with your friends in real-time</p>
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
                onClick={() => setShowFriendsList(!showFriendsList)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </CardTitle>
            <CardDescription className="text-slate-400">
              Chat with your friends
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {showFriendsList ? (
              <div className="space-y-1 max-h-[400px] overflow-y-auto p-4">
                <h3 className="text-sm font-medium text-slate-300 mb-2">Start chat with:</h3>
                {friends.length === 0 ? (
                  <p className="text-sm text-slate-400">No friends available. Add friends first!</p>
                ) : (
                  friends.map((friend: any) => {
                    const friendUser = friend.friend_user?.id === user.id ? friend.user_user : friend.friend_user;
                    return (
                      <button
                        key={friend.id}
                        onClick={() => handleCreateChat(friendUser.id)}
                        className="w-full text-left p-3 hover:bg-slate-700 transition-colors rounded"
                      >
                        <span className="text-slate-200">{friendUser.username}</span>
                      </button>
                    );
                  })
                )}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowFriendsList(false)}
                  className="w-full text-slate-400"
                >
                  Cancel
                </Button>
              </div>
            ) : (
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
                      onClick={() => setSelectedChatId(chat.id)}
                      className={`w-full text-left p-3 hover:bg-slate-700 transition-colors ${
                        selectedChatId === chat.id ? 'bg-slate-700' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          {chat.is_group_chat ? (
                            <Users className="h-4 w-4 text-slate-400" />
                          ) : (
                            <MessageSquare className="h-4 w-4 text-slate-400" />
                          )}
                          <span className="font-medium text-slate-200 truncate">
                            {getChatDisplayName(chat)}
                          </span>
                          {chat.is_group_chat && (
                            <Crown className="h-3 w-3 text-yellow-400" />
                          )}
                        </div>
                      </div>
                      {chat.lastMessage && (
                        <p className="text-xs text-slate-400 mt-1 truncate">
                          {chat.lastMessage.users?.username}: {chat.lastMessage.content}
                        </p>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chat Area */}
        <div className="lg:col-span-2">
          {selectedChat ? (
            <Card className="bg-slate-800 border-slate-700 h-full flex flex-col">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center space-x-2 text-slate-100">
                  {selectedChat.is_group_chat ? (
                    <Users className="h-5 w-5" />
                  ) : (
                    <MessageSquare className="h-5 w-5" />
                  )}
                  <span>{getChatDisplayName(selectedChat)}</span>
                  {selectedChat.is_group_chat && (
                    <Badge variant="outline" className="text-yellow-400 border-yellow-600">
                      Group
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription className="text-slate-400">
                  {selectedChat.participants.length} participant{selectedChat.participants.length !== 1 ? 's' : ''}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col p-0">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[400px]">
                  {messagesLoading ? (
                    <div className="text-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-slate-400 mx-auto" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center text-slate-400 py-8">
                      <MessageSquare className="h-8 w-8 mx-auto mb-2 text-slate-500" />
                      <p>No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    messages.map((message) => {
                      const isOwn = message.sender_id === user.id;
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
                                {message.users?.username}
                              </p>
                            )}
                            <p className="text-sm">{message.content}</p>
                            <p className="text-xs mt-1 opacity-70">
                              {new Date(message.sent_at).toLocaleTimeString()}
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
                          handleSendMessage();
                        }
                      }}
                    />
                    <Button
                      onClick={handleSendMessage}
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
    </div>
  );
}