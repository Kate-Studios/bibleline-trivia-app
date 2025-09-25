import React, {
  createContext,
  useContext,
  useEffect,
  ReactNode,
  useCallback,
  useMemo,
} from 'react';
import { useAuth as useClerkAuth, useUser } from '@clerk/clerk-react';
import backend from '~backend/client';
import type { UserProfile } from '~backend/auth/auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
  const { getToken, isSignedIn, isLoaded: isClerkLoaded } = useClerkAuth();
  const { user: clerkUser, isLoaded: isUserLoaded } = useUser();
  const queryClient = useQueryClient();

  const authedBackend = useMemo(() => {
    if (!isSignedIn) {
      console.log('User not signed in, returning unauthenticated backend');
      return backend;
    }

    return backend.with({
      auth: async () => {
        try {
          console.log('Getting auth token...');
          const token = await getToken();
          if (!token) {
            console.log('No token available');
            return undefined;
          }
          console.log('Token obtained successfully, length:', token.length);
          return { authorization: `Bearer ${token}` };
        } catch (error) {
          console.error('Failed to get auth token:', error);
          return undefined;
        }
      },
    });
  }, [getToken, isSignedIn]);

  // Sync user with our backend when Clerk user signs in
  useEffect(() => {
    if (isSignedIn && clerkUser && isClerkLoaded && isUserLoaded) {
      const sync = async () => {
        try {
          console.log("Syncing user with backend...", clerkUser.id);
          await authedBackend.auth.syncUser();
          // Invalidate profile query to refetch
          await queryClient.invalidateQueries({ queryKey: ['userProfile'] });
          console.log("User sync complete.");
        } catch (error: any) {
          console.error("Failed to sync user:", error);
          if (error?.message?.includes('invalid token')) {
            console.log('Token appears to be invalid, user may need to sign in again');
            // Don't log API errors for auth issues to avoid spam
            return;
          }
          logApiError(error, 'auth.syncUser', { userId: clerkUser.id });
        }
      };
      
      // Small delay to ensure Clerk is fully ready
      const timer = setTimeout(sync, 500);
      return () => clearTimeout(timer);
    }
  }, [isSignedIn, clerkUser?.id, authedBackend, queryClient, isClerkLoaded, isUserLoaded]);

  // Fetch user profile from our backend
  const { data: user, isLoading: isProfileLoading, refetch } = useQuery<UserProfile | null>({
    queryKey: ['userProfile'],
    queryFn: async () => {
      if (!isSignedIn || !isClerkLoaded || !isUserLoaded) {
        console.log('Not ready to fetch profile');
        return null;
      }
      try {
        console.log("Fetching user profile from backend...");
        const profile = await authedBackend.auth.getProfile();
        console.log("Profile fetched successfully:", profile);
        return profile;
      } catch (error: any) {
        console.error("Failed to fetch profile:", error);
        // If it's an authentication error, don't retry
        if (error?.code === 'unauthenticated' || 
            error?.message?.includes('unauthenticated') ||
            error?.message?.includes('invalid token')) {
          console.log("Authentication error, returning null");
          return null;
        }
        logApiError(error, 'auth.getProfile');
        throw error;
      }
    },
    enabled: !!isSignedIn && isClerkLoaded && isUserLoaded,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error: any) => {
      // Don't retry if it's an auth error
      if (error?.code === 'unauthenticated' || 
          error?.message?.includes('unauthenticated') ||
          error?.message?.includes('invalid token')) {
        return false;
      }
      return failureCount < 2;
    },
  });

  const getAuthenticatedBackend = useCallback(() => {
    console.log('Getting authenticated backend, isSignedIn:', isSignedIn);
    return authedBackend;
  }, [authedBackend, isSignedIn]);

  const refreshUser = useCallback(async () => {
    console.log('Refreshing user data...');
    return refetch();
  }, [refetch]);

  const value = {
    user,
    isSignedIn: !!isSignedIn,
    isLoading: !isClerkLoaded || !isUserLoaded || (isSignedIn && isProfileLoading),
    getAuthenticatedBackend,
    refreshUser,
  };

  console.log('AuthContext state:', {
    isSignedIn: !!isSignedIn,
    isClerkLoaded,
    isUserLoaded,
    isProfileLoading,
    hasUser: !!user,
    isLoading: value.isLoading
  });

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
