import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { RealtimeChannel } from '@supabase/supabase-js';

// Chat hook with real-time functionality
export function useChat() {
  const { user } = useAuth();
  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setChats([]);
      setLoading(false);
      return;
    }

    fetchChats();
  }, [user]);

  const fetchChats = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Get chats where user is a participant
      const { data: userChats, error } = await supabase
        .from('chat_participants')
        .select(`
          chat_id,
          chats!inner (
            id,
            name,
            is_group_chat,
            created_by,
            created_at,
            updated_at
          )
        `)
        .eq('user_id', user.id);

      if (error) throw error;

      // Get participants and last message for each chat
      const chatsWithDetails = await Promise.all(
        (userChats || []).map(async (item) => {
          const chat = item.chats as any;
          if (!chat) return null;

          // Get participants
          const { data: participants } = await supabase
            .from('chat_participants')
            .select(`
              user_id,
              joined_at,
              users (
                id,
                username,
                avatar_url
              )
            `)
            .eq('chat_id', chat.id);

          // Get last message
          const { data: lastMessage } = await supabase
            .from('messages')
            .select(`
              id,
              content,
              sent_at,
              sender_id,
              users (
                username
              )
            `)
            .eq('chat_id', chat.id)
            .order('sent_at', { ascending: false })
            .limit(1)
            .single();

          return {
            ...chat,
            participants: participants || [],
            lastMessage: lastMessage || null,
          };
        })
      );

      setChats(chatsWithDetails.filter(Boolean));
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const createChat = async (participantIds: string[], isGroupChat: boolean, name?: string) => {
    if (!user) return { error: 'Not authenticated' };

    try {
      // Create chat
      const { data: chat, error: chatError } = await supabase
        .from('chats')
        .insert({
          name,
          is_group_chat: isGroupChat,
          created_by: user.id,
        })
        .select()
        .single();

      if (chatError) throw chatError;

      // Add creator as participant
      await supabase
        .from('chat_participants')
        .insert({
          chat_id: chat.id,
          user_id: user.id,
        });

      // Add other participants
      if (participantIds.length > 0) {
        await supabase
          .from('chat_participants')
          .insert(
            participantIds.map(id => ({
              chat_id: chat.id,
              user_id: id,
            }))
          );
      }

      await fetchChats();
      return { chatId: chat.id, error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  };

  return {
    chats,
    loading,
    error,
    createChat,
    refetch: fetchChats,
  };
}

// Individual chat hook with real-time messages
export function useChatMessages(chatId: string | null) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!chatId || !user) {
      setMessages([]);
      setLoading(false);
      return;
    }

    // Fetch initial messages
    fetchMessages();

    // Set up real-time subscription
    const messagesChannel = supabase
      .channel(`chat:${chatId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          // Add new message to state
          fetchMessageWithUser(payload.new.id).then((message) => {
            if (message) {
              setMessages((prev) => [...prev, message]);
            }
          });
        }
      )
      .subscribe();

    setChannel(messagesChannel);

    // Cleanup
    return () => {
      if (messagesChannel) {
        supabase.removeChannel(messagesChannel);
      }
    };
  }, [chatId, user]);

  const fetchMessages = async () => {
    if (!chatId) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('messages')
        .select(`
          id,
          content,
          sent_at,
          sender_id,
          users (
            username,
            avatar_url
          )
        `)
        .eq('chat_id', chatId)
        .order('sent_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessageWithUser = async (messageId: string) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          id,
          content,
          sent_at,
          sender_id,
          users (
            username,
            avatar_url
          )
        `)
        .eq('id', messageId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching message:', error);
      return null;
    }
  };

  const sendMessage = async (content: string) => {
    if (!chatId || !user || !content.trim()) return { error: 'Invalid input' };

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          chat_id: chatId,
          sender_id: user.id,
          content: content.trim(),
        });

      if (error) throw error;
      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  };

  return {
    messages,
    loading,
    sendMessage,
    refetch: fetchMessages,
  };
}