import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/SupabaseAuthContext';

// User profile hook
export function useUserProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setProfile(null);
      setLoading(false);
      return;
    }

    async function fetchProfile() {
      if (!user?.id) return;
      
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error) throw error;
        setProfile(data);
      } catch (error: any) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, [user]);

  const updateProfile = async (updates: any) => {
    if (!user) return { error: 'Not authenticated' };

    try {
      const { error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', user.id);

      if (error) throw error;
      
      // Refresh profile data
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();
      
      setProfile(data);
      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  };

  return { profile, loading, error, updateProfile };
}

// Friends hook
export function useFriends() {
  const { user } = useAuth();
  const [friends, setFriends] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [sentRequests, setSentRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setFriends([]);
      setPendingRequests([]);
      setSentRequests([]);
      setLoading(false);
      return;
    }

    fetchFriends();
  }, [user]);

  const fetchFriends = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Get accepted friends
      const { data: acceptedFriends } = await supabase
        .from('friends')
        .select(`
          *,
          friend_user:users!friends_friend_id_fkey(*),
          user_user:users!friends_user_id_fkey(*)
        `)
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`)
        .eq('status', 'accepted');

      // Get pending requests (to user)
      const { data: pending } = await supabase
        .from('friends')
        .select(`
          *,
          requester:users!friends_user_id_fkey(*)
        `)
        .eq('friend_id', user.id)
        .eq('status', 'pending');

      // Get sent requests (by user)
      const { data: sent } = await supabase
        .from('friends')
        .select(`
          *,
          recipient:users!friends_friend_id_fkey(*)
        `)
        .eq('user_id', user.id)
        .eq('status', 'pending');

      setFriends(acceptedFriends || []);
      setPendingRequests(pending || []);
      setSentRequests(sent || []);
    } catch (error) {
      console.error('Error fetching friends:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendFriendRequest = async (friendId: string) => {
    if (!user) return { error: 'Not authenticated' };

    try {
      const { error } = await supabase
        .from('friends')
        .insert({
          user_id: user.id,
          friend_id: friendId,
          status: 'pending'
        });

      if (error) throw error;
      await fetchFriends();
      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  };

  const respondToFriendRequest = async (requestId: number, accept: boolean) => {
    try {
      const { error } = await supabase
        .from('friends')
        .update({
          status: accept ? 'accepted' : 'declined',
          responded_at: new Date().toISOString()
        })
        .eq('id', requestId);

      if (error) throw error;
      await fetchFriends();
      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  };

  const searchUsers = async (query: string) => {
    if (!user) return { users: [], error: 'Not authenticated' };

    try {
      // Get users excluding self and existing friends
      const { data: existingRelations } = await supabase
        .from('friends')
        .select('user_id, friend_id')
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`);

      const excludeIds = new Set([user.id]);
      existingRelations?.forEach(rel => {
        excludeIds.add(rel.user_id);
        excludeIds.add(rel.friend_id);
      });

      const { data: users, error } = await supabase
        .from('users')
        .select('id, username, avatar_url')
        .ilike('username', `%${query}%`)
        .not('id', 'in', `(${Array.from(excludeIds).join(',')})`)
        .limit(20);

      if (error) throw error;
      return { users: users || [], error: null };
    } catch (error: any) {
      return { users: [], error: error.message };
    }
  };

  return {
    friends,
    pendingRequests,
    sentRequests,
    loading,
    sendFriendRequest,
    respondToFriendRequest,
    searchUsers,
    refetch: fetchFriends
  };
}

// Game questions hook
export function useQuestions(difficulty?: string, category?: string) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchQuestions();
  }, [difficulty, category]);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      let query = supabase.from('questions').select('*');

      if (difficulty) {
        query = query.eq('difficulty', difficulty);
      }
      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query.limit(50);

      if (error) throw error;
      setQuestions(data || []);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return { questions, loading, error, refetch: fetchQuestions };
}

// Game session hook
export function useGameSession() {
  const { user } = useAuth();

  const saveGameSession = async (sessionData: {
    score: number;
    questions_answered: number;
    correct_answers: number;
    difficulty: string;
    category?: string;
  }) => {
    if (!user) return { error: 'Not authenticated' };

    try {
      const { error } = await supabase
        .from('game_sessions')
        .insert({
          user_id: user.id,
          ...sessionData
        });

      if (error) throw error;

      // Update user XP and stats
      const xpGained = sessionData.score;
      await supabase
        .from('users')
        .update({
          xp: `xp + ${xpGained}` as any,
          last_played_at: new Date().toISOString()
        })
        .eq('id', user.id);

      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  };

  const getGameHistory = async () => {
    if (!user) return { sessions: [], error: 'Not authenticated' };

    try {
      const { data, error } = await supabase
        .from('game_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('completed_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return { sessions: data || [], error: null };
    } catch (error: any) {
      return { sessions: [], error: error.message };
    }
  };

  return { saveGameSession, getGameHistory };
}