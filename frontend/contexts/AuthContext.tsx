import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useCallback,
  ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import backend from '~backend/client';
import type { UserProfile } from '~backend/auth/auth';

import { useAuth as useSupabaseAuth } from './SupabaseAuthContext';
import { supabase } from '../lib/supabase';
import { logApiError } from '../utils/errorLogger';

interface AuthContextType {
  user: UserProfile | null | undefined;
  isSignedIn: boolean;
  isLoading: boolean;
  getAuthenticatedBackend: () => typeof backend;
  refreshUser: () => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { session, user: supabaseUser, loading: supabaseLoading } = useSupabaseAuth();
  const queryClient = useQueryClient();

  const authedBackend = useMemo(() => {
    if (!session?.access_token) {
      return backend;
    }

    return backend.with({
      auth: async () => {
        try {
          const { data } = await supabase.auth.getSession();
          const token = data.session?.access_token ?? session.access_token;
          if (!token) {
            return undefined;
          }
          return { authorization: `Bearer ${token}` };
        } catch (error) {
          console.error('Failed to get Supabase auth session:', error);
          return undefined;
        }
      },
    });
  }, [session?.access_token]);

  useEffect(() => {
    if (!session?.access_token || !supabaseUser?.id || supabaseLoading) {
      return;
    }

    const sync = async () => {
      try {
        await authedBackend.auth.syncUser();
        await queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      } catch (error: any) {
        if (error?.message?.includes('invalid token')) {
          console.warn('Supabase token invalid while syncing user');
          return;
        }
        logApiError(error, 'auth.syncUser', { userId: supabaseUser.id });
      }
    };

    const timer = setTimeout(sync, 300);
    return () => clearTimeout(timer);
  }, [session?.access_token, supabaseUser?.id, authedBackend, queryClient, supabaseLoading]);

  const {
    data: user,
    isLoading: isProfileLoading,
    refetch,
  } = useQuery<UserProfile | null>({
    queryKey: ['userProfile'],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token ?? session?.access_token;
      if (!token) {
        return null;
      }

      try {
        return await authedBackend.auth.getProfile();
      } catch (error: any) {
        if (
          error?.code === 'unauthenticated' ||
          error?.message?.includes('unauthenticated') ||
          error?.message?.includes('invalid token')
        ) {
          console.warn('Authentication error while fetching profile');
          return null;
        }
        logApiError(error, 'auth.getProfile');
        throw error;
      }
    },
    enabled: !!session?.access_token && !supabaseLoading,
    staleTime: 5 * 60 * 1000,
    retry: (failureCount, error: any) => {
      if (
        error?.code === 'unauthenticated' ||
        error?.message?.includes('unauthenticated') ||
        error?.message?.includes('invalid token')
      ) {
        return false;
      }
      return failureCount < 2;
    },
  });

  const getAuthenticatedBackend = useCallback(() => authedBackend, [authedBackend]);

  const refreshUser = useCallback(async () => {
    return refetch();
  }, [refetch]);

  const isSignedIn = !!session?.access_token;
  const isLoading = supabaseLoading || (isSignedIn && isProfileLoading);

  const value: AuthContextType = {
    user,
    isSignedIn,
    isLoading,
    getAuthenticatedBackend,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
