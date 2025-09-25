import { createClient } from '@supabase/supabase-js';
import { supabaseUrl, supabaseAnonKey } from '../config';

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
});

// Database types (we'll expand these as we build the schema)
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          username: string;
          full_name?: string;
          avatar_url?: string;
          xp: number;
          streak: number;
          is_premium: boolean;
          last_played_at?: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          username: string;
          full_name?: string;
          avatar_url?: string;
          xp?: number;
          streak?: number;
          is_premium?: boolean;
          last_played_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          username?: string;
          full_name?: string;
          avatar_url?: string;
          xp?: number;
          streak?: number;
          is_premium?: boolean;
          last_played_at?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      questions: {
        Row: {
          id: string;
          question: string;
          options: string[];
          correct_answer: string;
          difficulty: 'easy' | 'medium' | 'hard';
          category: string;
          verse_reference?: string;
          explanation?: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          question: string;
          options: string[];
          correct_answer: string;
          difficulty: 'easy' | 'medium' | 'hard';
          category: string;
          verse_reference?: string;
          explanation?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          question?: string;
          options?: string[];
          correct_answer?: string;
          difficulty?: 'easy' | 'medium' | 'hard';
          category?: string;
          verse_reference?: string;
          explanation?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      friends: {
        Row: {
          id: number;
          user_id: string;
          friend_id: string;
          status: 'pending' | 'accepted' | 'declined';
          requested_at: string;
          responded_at?: string;
        };
        Insert: {
          id?: number;
          user_id: string;
          friend_id: string;
          status?: 'pending' | 'accepted' | 'declined';
          requested_at?: string;
          responded_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          friend_id?: string;
          status?: 'pending' | 'accepted' | 'declined';
          requested_at?: string;
          responded_at?: string;
        };
      };
      chats: {
        Row: {
          id: string;
          name?: string;
          is_group_chat: boolean;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name?: string;
          is_group_chat: boolean;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          is_group_chat?: boolean;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      chat_participants: {
        Row: {
          id: number;
          chat_id: string;
          user_id: string;
          joined_at: string;
        };
        Insert: {
          id?: number;
          chat_id: string;
          user_id: string;
          joined_at?: string;
        };
        Update: {
          id?: number;
          chat_id?: string;
          user_id?: string;
          joined_at?: string;
        };
      };
      messages: {
        Row: {
          id: string;
          chat_id: string;
          sender_id: string;
          content: string;
          sent_at: string;
        };
        Insert: {
          id?: string;
          chat_id: string;
          sender_id: string;
          content: string;
          sent_at?: string;
        };
        Update: {
          id?: string;
          chat_id?: string;
          sender_id?: string;
          content?: string;
          sent_at?: string;
        };
      };
      game_sessions: {
        Row: {
          id: string;
          user_id: string;
          score: number;
          questions_answered: number;
          correct_answers: number;
          difficulty: 'easy' | 'medium' | 'hard';
          category?: string;
          completed_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          score: number;
          questions_answered: number;
          correct_answers: number;
          difficulty: 'easy' | 'medium' | 'hard';
          category?: string;
          completed_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          score?: number;
          questions_answered?: number;
          correct_answers?: number;
          difficulty?: 'easy' | 'medium' | 'hard';
          category?: string;
          completed_at?: string;
          created_at?: string;
        };
      };
    };
  };
}